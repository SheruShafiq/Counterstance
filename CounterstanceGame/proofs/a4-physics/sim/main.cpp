// Proof A4: two physical bodies driven toward an animation clip (layer 3 of the correction system).
//
//   a4sim <bodies.txt> <targets.txt> <out_dir> [limb_gain 0.6] [steps_per_frame 8] [trunk_gain 1.0] [box_ranges 1] [max_lin_acc 0] [max_ang_acc 0]
//
// Each fighter is 18 solid parts joined by human-range joints (swing-twist cones, hinges at elbows and knees). On every
// physics step each part is given the velocity that would carry it toward where the clip puts it, then Jolt resolves the
// joints, the floor and contact between the two bodies, so a pose the clip asks for but a body cannot take is not taken.
// At the cut frame his head is freed and his drive fades out: he becomes a ragdoll with a little joint friction.
//
// Writes <out_dir>/sim.txt (same format as targets.txt) and <out_dir>/measure.json: per frame, how deep parts overlap
// (between the two fighters, within one fighter, into the floor) for the clip as it was and for the simulated result,
// and how far the simulation strayed from the clip.

#include <Jolt/Jolt.h>
#include <Jolt/RegisterTypes.h>
#include <Jolt/Core/Factory.h>
#include <Jolt/Core/TempAllocator.h>
#include <Jolt/Core/JobSystemSingleThreaded.h>
#include <Jolt/Physics/PhysicsSettings.h>
#include <Jolt/Physics/PhysicsSystem.h>
#include <Jolt/Physics/Collision/Shape/BoxShape.h>
#include <Jolt/Physics/Collision/Shape/CapsuleShape.h>
#include <Jolt/Physics/Collision/Shape/RotatedTranslatedShape.h>
#include <Jolt/Physics/Collision/GroupFilterTable.h>
#include <Jolt/Physics/Collision/CollideShape.h>
#include <Jolt/Physics/Collision/CollisionCollectorImpl.h>
#include <Jolt/Physics/Collision/NarrowPhaseQuery.h>
#include <Jolt/Physics/Body/BodyCreationSettings.h>
#include <Jolt/Physics/Constraints/SwingTwistConstraint.h>
#include <Jolt/Physics/Constraints/HingeConstraint.h>
#include <Jolt/Physics/Constraints/SixDOFConstraint.h>

#include <algorithm>
#include <cmath>
#include <cstdarg>
#include <cstdio>
#include <fstream>
#include <map>
#include <sstream>
#include <string>
#include <vector>

using namespace JPH;

static void TraceImpl(const char *inFMT, ...)
{
	va_list list;
	va_start(list, inFMT);
	vprintf(inFMT, list);
	va_end(list);
	printf("\n");
}

namespace Layers { static constexpr ObjectLayer STATIC = 0, MOVING = 1, NUM = 2; }
namespace BPLayers { static constexpr BroadPhaseLayer STATIC(0), MOVING(1); static constexpr uint NUM = 2; }

class BPLayerInterface final : public BroadPhaseLayerInterface
{
public:
	uint GetNumBroadPhaseLayers() const override { return BPLayers::NUM; }
	BroadPhaseLayer GetBroadPhaseLayer(ObjectLayer l) const override { return l == Layers::STATIC ? BPLayers::STATIC : BPLayers::MOVING; }
#if defined(JPH_EXTERNAL_PROFILE) || defined(JPH_PROFILE_ENABLED)
	const char *GetBroadPhaseLayerName(BroadPhaseLayer l) const override { return l == BPLayers::STATIC ? "STATIC" : "MOVING"; }
#endif
};
class ObjVsBP final : public ObjectVsBroadPhaseLayerFilter
{
public:
	bool ShouldCollide(ObjectLayer o, BroadPhaseLayer b) const override { return o == Layers::MOVING || b == BPLayers::MOVING; }
};
class ObjVsObj final : public ObjectLayerPairFilter
{
public:
	bool ShouldCollide(ObjectLayer a, ObjectLayer b) const override { return a == Layers::MOVING || b == Layers::MOVING; }
};

struct Pose { Vec3 p; Quat q; };
struct Part
{
	std::string name, parent, type;
	Vec3 c, a, b, half;
	float r = 0;
	BodyID id;
	Body *body = nullptr;
};
struct Figure
{
	std::string name;
	std::vector<Part> parts;
	std::map<std::string, int> index;
	Ref<GroupFilterTable> filter;
	std::vector<std::pair<std::string, std::string>> skips;
	std::vector<std::vector<std::string>> joints;
	std::map<std::string, Constraint *> made;
};

static Vec3 V(std::istringstream &s) { float x, y, z; s >> x >> y >> z; return Vec3(x, y, z); }

int main(int argc, char **argv)
{
	if (argc < 4) { printf("usage: a4sim <bodies.txt> <targets.txt> <out_dir> [gain] [steps_per_frame]\n"); return 1; }
	const std::string out_dir = argv[3];
	const float gain = argc > 4 ? (float)atof(argv[4]) : 0.6f;
	const int substeps = argc > 5 ? atoi(argv[5]) : 8;
	const float trunk_gain = argc > 6 ? (float)atof(argv[6]) : 1.0f;     // hips and spine are held harder than limbs
	const bool pyramid = argc > 7 ? atoi(argv[7]) != 0 : true;
	// the muscles' ceiling: how fast the drive may change a part's speed (m/s^2, rad/s^2); 0 = no ceiling
	const float max_lin_acc = argc > 8 ? (float)atof(argv[8]) : 0.0f;
	const float max_ang_acc = argc > 9 ? (float)atof(argv[9]) : 0.0f;

	// ---- read the bodies --------------------------------------------------------------------------------------------
	std::vector<Figure> figs;
	int cut = -1, f0 = 1, f1 = 1, fps = 30;
	std::string victim = "him";                 // a victim line in the bodies file: which figure the cut kills (default him)
	bool has_push = false;                       // a push line in the bodies file: which way the freed head is sent
	Vec3 push_dir = Vec3::sZero();
	{
		std::ifstream in(argv[1]);
		std::string line;
		while (std::getline(in, line))
		{
			std::istringstream s(line);
			std::string k;
			s >> k;
			if (k == "figure") { figs.emplace_back(); s >> figs.back().name; }
			else if (k == "part")
			{
				Part p;
				s >> p.name >> p.parent >> p.type;
				p.c = V(s);
				if (p.type == "capsule") { p.a = V(s); p.b = V(s); s >> p.r; }
				else p.half = V(s);
				figs.back().index[p.name] = (int)figs.back().parts.size();
				figs.back().parts.push_back(p);
			}
			else if (k == "swing" || k == "hinge" || k == "sixdof")
			{
				std::vector<std::string> t{ k };
				std::string w;
				while (s >> w) t.push_back(w);
				figs.back().joints.push_back(t);
			}
			else if (k == "skip") { std::string a, b; s >> a >> b; figs.back().skips.push_back({ a, b }); }
			else if (k == "cut") s >> cut;
			else if (k == "victim") s >> victim;
			else if (k == "push") { push_dir = V(s); has_push = true; }
			else if (k == "frames") s >> f0 >> f1 >> fps;
		}
	}
	const int nf = f1 - f0 + 1;
	// reaching by the hand: in these windows the listed parts get no drive of their own; the hand at the end of the
	// chain is driven and the joints find the arm (or leg) that delivers it, inside their ranges
	struct Free { std::string fig, part; int a, b; };
	std::vector<Free> frees;
	// "aim <fig> <part> <a> <b> x y z": only the direction of the part's local axis (x y z) is driven, not its roll;
	// "pos <fig> <part> <a> <b>": only its place is driven
	struct Aim { std::string mode, fig, part; int a, b; Vec3 axis, goal; bool has_goal = false; };   // goal: a fixed world direction
	std::vector<Aim> aims;
	{
		std::string ep = std::string(argv[1]);
		ep = ep.substr(0, ep.find_last_of("/\\") + 1) + "effectors.txt";
		std::ifstream in(ep);
		std::string line;
		while (std::getline(in, line))
		{
			std::istringstream s(line);
			std::string fig, part; int a, b;
			if (line.rfind("aim ", 0) == 0 || line.rfind("pos ", 0) == 0)
			{
				Aim m; s >> m.mode >> m.fig >> m.part >> m.a >> m.b;
				if (m.mode == "aim")
				{
					m.axis = V(s).Normalized();
					float gx, gy, gz;
					if (s >> gx >> gy >> gz) { m.goal = Vec3(gx, gy, gz).Normalized(); m.has_goal = true; }
				}
				aims.push_back(m);
				printf("A4 %s %s %s frames %d-%d\n", m.mode.c_str(), m.fig.c_str(), m.part.c_str(), m.a, m.b);
				continue;
			}
			if (!(s >> fig >> a >> b)) continue;
			while (s >> part) { frees.push_back({ fig, part, a, b }); printf("A4 free %s %s frames %d-%d\n", fig.c_str(), part.c_str(), a, b); }
		}
	}
	// targets[frame][fig][part]
	std::vector<std::vector<std::vector<Pose>>> tg(nf);
	for (auto &fr : tg) { fr.resize(figs.size()); for (size_t i = 0; i < figs.size(); ++i) fr[i].resize(figs[i].parts.size()); }
	{
		std::ifstream in(argv[2]);
		std::string line;
		while (std::getline(in, line))
		{
			std::istringstream s(line);
			int f; std::string fig, part;
			s >> f >> fig >> part;
			Vec3 p = V(s);
			float x, y, z, w; s >> x >> y >> z >> w;
			for (size_t i = 0; i < figs.size(); ++i)
				if (figs[i].name == fig) tg[f - f0][i][figs[i].index[part]] = { p, Quat(x, y, z, w).Normalized() };
		}
	}
	printf("A4 read %d frames, cut at %d, %d substeps, gain %.2f\n", nf, cut, substeps, gain);

	// ---- Jolt -------------------------------------------------------------------------------------------------------
	RegisterDefaultAllocator();
	Trace = TraceImpl;
	Factory::sInstance = new Factory();
	RegisterTypes();
	TempAllocatorImpl temp(32 * 1024 * 1024);
	JobSystemSingleThreaded jobs(cMaxPhysicsJobs);
	BPLayerInterface bpl; ObjVsBP ovb; ObjVsObj ovo;
	PhysicsSystem sys;
	sys.Init(256, 0, 4096, 4096, bpl, ovb, ovo);
	sys.SetGravity(Vec3(0, 0, -9.81f));
	PhysicsSettings ps = sys.GetPhysicsSettings();
	ps.mNumVelocitySteps = 16;
	ps.mNumPositionSteps = 4;
	sys.SetPhysicsSettings(ps);
	BodyInterface &bi = sys.GetBodyInterface();

	BodyCreationSettings floor_s(new BoxShape(Vec3(20, 20, 0.5f)), RVec3(0, 0, -0.5f), Quat::sIdentity(), EMotionType::Static, Layers::STATIC);
	floor_s.mFriction = 0.9f;
	BodyID floor_id = bi.CreateAndAddBody(floor_s, EActivation::DontActivate);

	// bodies are made in the rest pose (armature axes, no rotation), joints are made there, then everything is moved
	// to the clip's first frame
	std::map<uint32, std::pair<int, int>> who;
	for (size_t fi = 0; fi < figs.size(); ++fi)
	{
		Figure &F = figs[fi];
		F.filter = new GroupFilterTable((uint)F.parts.size());
		for (auto &sk : F.skips) F.filter->DisableCollision(F.index[sk.first], F.index[sk.second]);
		for (size_t pi = 0; pi < F.parts.size(); ++pi)
		{
			Part &P = F.parts[pi];
			RefConst<Shape> shape;
			if (P.type == "capsule")
			{
				Vec3 d = P.b - P.a;
				float hh = std::max(0.01f, 0.5f * d.Length());
				shape = RotatedTranslatedShapeSettings(Vec3::sZero(), Quat::sFromTo(Vec3::sAxisY(), d.Normalized()), new CapsuleShape(hh, P.r)).Create().Get();
			}
			else
			{
				Vec3 h = Vec3::sMax(P.half, Vec3::sReplicate(0.015f));
				shape = new BoxShape(h, 0.01f);
			}
			BodyCreationSettings bs(shape, RVec3(P.c), Quat::sIdentity(), EMotionType::Dynamic, Layers::MOVING);
			bs.mCollisionGroup = CollisionGroup(F.filter, (CollisionGroup::GroupID)fi, (CollisionGroup::SubGroupID)pi);
			bs.mAllowSleeping = false;
			bs.mFriction = 0.6f;
			bs.mLinearDamping = 0.05f;
			bs.mAngularDamping = 0.05f;
			bs.mMaxAngularVelocity = 120.0f;
			if (P.name.rfind("hand", 0) == 0 || P.name.rfind("lowerarm", 0) == 0 || P.name.rfind("foot", 0) == 0)
				bs.mMotionQuality = EMotionQuality::LinearCast;
			P.body = bi.CreateBody(bs);
			P.id = P.body->GetID();
			bi.AddBody(P.id, EActivation::Activate);
			who[P.id.GetIndexAndSequenceNumber()] = { (int)fi, (int)pi };
		}
		for (auto &j : F.joints)
		{
			auto f = [&](int i) { return (float)atof(j[i].c_str()); };
			auto v = [&](int i) { return Vec3(f(i), f(i + 1), f(i + 2)); };
			Part &C = F.parts[F.index[j[1]]];
			Part &Pp = F.parts[F.index[C.parent]];
			Constraint *c;
			if (j[0] == "hinge")
			{
				HingeConstraintSettings hs;
				hs.mPoint1 = hs.mPoint2 = RVec3(v(2));
				hs.mHingeAxis1 = hs.mHingeAxis2 = v(5).Normalized();
				hs.mNormalAxis1 = hs.mNormalAxis2 = v(8).Normalized();
				hs.mLimitsMin = f(11);
				hs.mLimitsMax = f(12);
				hs.mMaxFrictionTorque = 2.0f;
				HingeConstraint *h = static_cast<HingeConstraint *>(hs.Create(*Pp.body, *C.body));
				// which way is flexion? turn the child about the hinge axis and read the angle back
				Quat q0 = C.body->GetRotation();
				bi.SetRotation(C.id, Quat::sRotation(hs.mHingeAxis1, 0.5f), EActivation::DontActivate);
				float ang = h->GetCurrentAngle();
				bi.SetRotation(C.id, q0, EActivation::DontActivate);
				if (ang < 0) h->SetLimits(-f(12), -f(11));
				printf("A4 %s %s hinge: +0.5 rad about the axis reads %+.2f, limits %s\n", F.name.c_str(), C.name.c_str(), ang, ang < 0 ? "flipped" : "as given");
				c = h;
			}
			else if (j[0] == "sixdof")
			{
				using A = SixDOFConstraintSettings::EAxis;
				SixDOFConstraintSettings ss;
				ss.mPosition1 = ss.mPosition2 = RVec3(v(2));
				ss.mAxisX1 = ss.mAxisX2 = v(5).Normalized();
				ss.mAxisY1 = ss.mAxisY2 = v(8).Normalized();
				// wrists and ankles have a round range (a cone); the rest are ranged per direction (a box)
				const bool round = C.name.rfind("hand", 0) == 0 || C.name.rfind("foot", 0) == 0;
				ss.mSwingType = round ? ESwingType::Cone : ESwingType::Pyramid;
				ss.MakeFixedAxis(A::TranslationX); ss.MakeFixedAxis(A::TranslationY); ss.MakeFixedAxis(A::TranslationZ);
				ss.SetLimitedAxis(A::RotationZ, f(11), f(12));      // fore and aft
				ss.SetLimitedAxis(A::RotationY, f(13), f(14));      // sideways (mirrored)
				ss.SetLimitedAxis(A::RotationX, f(15), f(16));      // twist
				for (int ax = A::RotationX; ax <= A::RotationZ; ++ax) ss.mMaxFriction[ax] = 2.0f;
				SixDOFConstraint *sc = static_cast<SixDOFConstraint *>(ss.Create(*Pp.body, *C.body));
				if (C.name == "thigh_l" || C.name == "upperarm_l")
				{	// check the sign: swing the bone toward fw by 0.4 rad and read the constraint's own rotation
					Vec3 x = ss.mAxisX1, y = ss.mAxisY1, z = x.Cross(y);
					Quat q0 = C.body->GetRotation();
					bi.SetRotation(C.id, Quat::sRotation(z, 0.4f), EActivation::DontActivate);
					Quat r = sc->GetRotationInConstraintSpace();
					bi.SetRotation(C.id, q0, EActivation::DontActivate);
					printf("A4 %s %s six-axis: 0.4 rad toward fw reads z %+.3f (positive = fore-aft on RotationZ as intended)\n", F.name.c_str(), C.name.c_str(), r.GetZ());
				}
				c = sc;
			}
			else
			{
				SwingTwistConstraintSettings ss;
				ss.mPosition1 = ss.mPosition2 = RVec3(v(2));
				ss.mTwistAxis1 = v(5).Normalized(); ss.mPlaneAxis1 = v(8).Normalized();
				ss.mTwistAxis2 = v(11).Normalized(); ss.mPlaneAxis2 = v(14).Normalized();
				ss.mNormalHalfConeAngle = f(17);
				ss.mPlaneHalfConeAngle = f(18);
				ss.mTwistMinAngle = f(19);
				ss.mTwistMaxAngle = f(20);
				ss.mMaxFrictionTorque = 2.0f;
				// shoulders and hips: a box of ranges (each direction on its own), so combinations such as across the
				// chest and down, which a two-handed grip needs, are not cut off by an ellipse
				if (pyramid && (C.name.rfind("upperarm", 0) == 0 || C.name.rfind("thigh", 0) == 0)) ss.mSwingType = ESwingType::Pyramid;
				c = ss.Create(*Pp.body, *C.body);
			}
			sys.AddConstraint(c);
			F.made[C.name] = c;
		}
	}
	sys.OptimizeBroadPhase();

	auto place = [&](int f)
	{
		for (size_t fi = 0; fi < figs.size(); ++fi)
			for (size_t pi = 0; pi < figs[fi].parts.size(); ++pi)
			{
				const Pose &t = tg[f][fi][pi];
				bi.SetPositionAndRotation(figs[fi].parts[pi].id, RVec3(t.p), t.q, EActivation::Activate);
				bi.SetLinearAndAngularVelocity(figs[fi].parts[pi].id, Vec3::sZero(), Vec3::sZero());
			}
	};

	// ---- overlap meter: every part against the world, deepest overlap per kind ----------------------------------------
	struct Depth { float cross = 0, self = 0, floor = 0; };
	auto measure = [&]() -> Depth
	{
		Depth d;
		const BodyLockInterfaceNoLock &locks = sys.GetBodyLockInterfaceNoLock();
		for (size_t fi = 0; fi < figs.size(); ++fi)
			for (size_t pi = 0; pi < figs[fi].parts.size(); ++pi)
			{
				BodyLockRead lock(locks, figs[fi].parts[pi].id);
				const Body &b = lock.GetBody();
				class F final : public BodyFilter
				{
				public:
					const Body *me;
					bool ShouldCollide(const BodyID &id) const override { return id != me->GetID(); }
					bool ShouldCollideLocked(const Body &o) const override { return me->GetCollisionGroup().CanCollide(o.GetCollisionGroup()); }
				} filt;
				filt.me = &b;
				AllHitCollisionCollector<CollideShapeCollector> col;
				CollideShapeSettings cs;
				sys.GetNarrowPhaseQueryNoLock().CollideShape(b.GetShape(), Vec3::sReplicate(1.0f), b.GetCenterOfMassTransform(), cs, RVec3::sZero(), col, {}, {}, filt);
				for (auto &h : col.mHits)
				{
					float depth = h.mPenetrationDepth;
					if (h.mBodyID2 == floor_id) d.floor = std::max(d.floor, depth);
					else
					{
						auto o = who[h.mBodyID2.GetIndexAndSequenceNumber()];
						if (o.first == (int)fi) d.self = std::max(d.self, depth);
						else d.cross = std::max(d.cross, depth);
					}
				}
			}
		return d;
	};

	std::vector<Depth> before(nf), after(nf);
	for (int f = 0; f < nf; ++f) { place(f); before[f] = measure(); }

	// ---- simulate -----------------------------------------------------------------------------------------------------
	const float dt = 1.0f / (fps * substeps);
	int him = -1;
	for (size_t i = 0; i < figs.size(); ++i) if (figs[i].name == victim) him = (int)i;
	auto target_at = [&](int fi, int pi, float t) -> Pose     // t in frames from f0
	{
		t = std::min(std::max(t, 0.0f), (float)(nf - 1));
		int a = std::min((int)t, nf - 2);
		float u = t - a;
		const Pose &A = tg[a][fi][pi], &B = tg[a + 1][fi][pi];
		Quat qb = A.q.Dot(B.q) < 0 ? -B.q : B.q;
		return { A.p + (B.p - A.p) * u, A.q.SLERP(qb, u).Normalized() };
	};

	std::vector<std::vector<std::vector<Pose>>> out(nf, std::vector<std::vector<Pose>>(figs.size()));
	std::vector<float> stray_her(nf, 0), stray_him(nf, 0);
	place(0);
	auto record = [&](int f)
	{
		for (size_t fi = 0; fi < figs.size(); ++fi)
		{
			out[f][fi].resize(figs[fi].parts.size());
			for (size_t pi = 0; pi < figs[fi].parts.size(); ++pi)
			{
				Vec3 p = Vec3(bi.GetPosition(figs[fi].parts[pi].id));
				out[f][fi][pi] = { p, bi.GetRotation(figs[fi].parts[pi].id) };
				float e = (p - tg[f][fi][pi].p).Length();
				if ((int)fi == him) stray_him[f] = std::max(stray_him[f], e);
				else stray_her[f] = std::max(stray_her[f], e);
			}
		}
	};
	record(0);
	after[0] = measure();
	const int cut_i = cut - f0;
	bool freed = false;
	for (int f = 0; f < nf - 1; ++f)
	{
		// a cut in time (the hidden strike of a re-timed clip): when a figure's next pose is far from this one, it is placed
		// there, at rest, instead of being dragged across the gap
		for (size_t fi = 0; fi < figs.size(); ++fi)
		{
			float jump = 0;
			for (size_t pi = 0; pi < figs[fi].parts.size(); ++pi) jump = std::max(jump, (tg[f + 1][fi][pi].p - tg[f][fi][pi].p).Length());
			if (jump > 0.3f && !((int)fi == him && freed))
			{
				for (size_t pi = 0; pi < figs[fi].parts.size(); ++pi)
				{
					bi.SetPositionAndRotation(figs[fi].parts[pi].id, RVec3(tg[f + 1][fi][pi].p), tg[f + 1][fi][pi].q, EActivation::Activate);
					bi.SetLinearAndAngularVelocity(figs[fi].parts[pi].id, Vec3::sZero(), Vec3::sZero());
				}
				printf("A4 frame %d -> %d: %s jumps %.2f m, placed\n", f + f0, f + 1 + f0, figs[fi].name.c_str(), jump);
			}
		}
		if (him >= 0 && cut_i >= 0 && f == cut_i && !freed)
		{
			Figure &H = figs[him];
			H.made["head"]->SetEnabled(false);
			// the blade's push: along her sword hand's travel over the cut, plus a lift
			int hand = figs[1 - him].index["hand_r"];
			Vec3 hv = (tg[std::min(f + 1, nf - 1)][1 - him][hand].p - tg[std::max(f - 1, 0)][1 - him][hand].p) * (0.5f * fps);
			hv.SetZ(0);
			if (hv.Length() < 0.5f)          // the blade is already still (a delayed death): away from her, along the cut
			{
				int pel = figs[1 - him].index["pelvis"];      // along her travel since the start (she passed him)
				hv = tg[f][1 - him][pel].p - tg[0][1 - him][pel].p;
				if (hv.Length() < 0.3f) hv = tg[f][him][H.index["head"]].p - tg[f][1 - him][pel].p;
				hv.SetZ(0);
			}
			if (has_push) { hv = push_dir; hv.SetZ(0); }   // the scene says where the cut sends it
			Vec3 push = (hv.LengthSq() > 1e-6f ? hv.Normalized() * 2.0f : Vec3::sZero()) + Vec3(0, 0, 1.5f);
			BodyID hid = H.parts[H.index["head"]].id;
			bi.SetLinearVelocity(hid, bi.GetLinearVelocity(hid) + push);
			bi.SetAngularVelocity(hid, Vec3(4.0f, 0.0f, 2.0f));
			freed = true;
			printf("A4 cut at frame %d: head freed, push %.2f %.2f %.2f m/s\n", cut, push.GetX(), push.GetY(), push.GetZ());
		}
		for (int s = 1; s <= substeps; ++s)
		{
			float t_next = f + (float)s / substeps;
			for (size_t fi = 0; fi < figs.size(); ++fi)
			{
				float w = 1.0f;
				if ((int)fi == him && cut_i >= 0 && t_next > cut_i)
					w = std::max(0.0f, 1.0f - (t_next - cut_i) / 3.0f);   // his drive fades over three frames
				if (w <= 0) continue;
				for (size_t pi = 0; pi < figs[fi].parts.size(); ++pi)
				{
					Part &P = figs[fi].parts[pi];
					if ((int)fi == him && freed && P.name == "head") continue;
					bool is_free = false;
					for (auto &fr : frees)
						if (fr.fig == figs[fi].name && fr.part == P.name && t_next + f0 >= fr.a && t_next + f0 <= fr.b) is_free = true;
					if (is_free) continue;
					Pose T = target_at((int)fi, (int)pi, t_next);
					Vec3 p = Vec3(bi.GetPosition(P.id));
					Quat q = bi.GetRotation(P.id);
					const bool trunk = P.name == "pelvis" || P.name.rfind("spine", 0) == 0;
					const float g = trunk ? trunk_gain : gain;
					Vec3 v = (T.p - p) * (g / dt);
					Quat dq = T.q * q.Conjugated();
					bool no_turn = false, effector = false;
					for (auto &m : aims)
						if (m.fig == figs[fi].name && m.part == P.name && t_next + f0 >= m.a && t_next + f0 <= m.b)
						{
							effector = true;                        // the hand delivering the move is not capped
							if (m.mode == "pos") no_turn = true;
							else dq = Quat::sFromTo(q * m.axis, m.has_goal ? m.goal : T.q * m.axis);
						}
					if (dq.GetW() < 0) dq = -dq;
					Vec3 axis; float ang;
					dq.GetAxisAngle(axis, ang);
					Vec3 om = ang > 1e-6f && !no_turn ? axis * (ang * g / dt) : Vec3::sZero();
					if (no_turn) om = bi.GetAngularVelocity(P.id);
					if (v.Length() > 20.0f) v = v.Normalized() * 20.0f;
					if (om.Length() > 60.0f) om = om.Normalized() * 60.0f;
					if (max_lin_acc > 0 && !effector)
					{
						Vec3 v0 = bi.GetLinearVelocity(P.id), dv = v - v0;
						if (dv.Length() > max_lin_acc * dt) v = v0 + dv.Normalized() * (max_lin_acc * dt);
					}
					if (max_ang_acc > 0 && !effector)
					{
						Vec3 w0 = bi.GetAngularVelocity(P.id), dw = om - w0;
						if (dw.Length() > max_ang_acc * dt) om = w0 + dw.Normalized() * (max_ang_acc * dt);
					}
					if (w < 1.0f)
					{
						v = v * w + bi.GetLinearVelocity(P.id) * (1 - w);
						om = om * w + bi.GetAngularVelocity(P.id) * (1 - w);
					}
					bi.SetLinearAndAngularVelocity(P.id, v, om);
				}
			}
			sys.Update(dt, 1, &temp, &jobs);
		}
		record(f + 1);
		after[f + 1] = measure();
	}

	// ---- write ----------------------------------------------------------------------------------------------------------
	FILE *so = fopen((out_dir + "/sim.txt").c_str(), "w");
	for (int f = 0; f < nf; ++f)
		for (size_t fi = 0; fi < figs.size(); ++fi)
			for (size_t pi = 0; pi < figs[fi].parts.size(); ++pi)
			{
				const Pose &P = out[f][fi][pi];
				fprintf(so, "%d %s %s %.6f %.6f %.6f %.6f %.6f %.6f %.6f\n", f + f0, figs[fi].name.c_str(), figs[fi].parts[pi].name.c_str(),
						P.p.GetX(), P.p.GetY(), P.p.GetZ(), P.q.GetX(), P.q.GetY(), P.q.GetZ(), P.q.GetW());
			}
	fclose(so);

	auto summary = [&](const std::vector<Depth> &D, float Depth::*m, int &frames1cm, float &worst, int &wf)
	{
		frames1cm = 0; worst = 0; wf = 0;
		for (int f = 0; f < nf; ++f)
		{
			float x = D[f].*m;
			if (x > 0.01f) ++frames1cm;
			if (x > worst) { worst = x; wf = f + f0; }
		}
	};
	FILE *mo = fopen((out_dir + "/measure.json").c_str(), "w");
	fprintf(mo, "{\n \"frames\": %d, \"cut\": %d, \"gain\": %.3f, \"substeps\": %d,\n", nf, cut, gain, substeps);
	const char *names[3] = { "between_fighters", "within_one_fighter", "into_floor" };
	float Depth::*mem[3] = { &Depth::cross, &Depth::self, &Depth::floor };
	for (int k = 0; k < 3; ++k)
	{
		int a1, aw, b1, bw; float aW, bW;
		summary(before, mem[k], a1, aW, aw);
		summary(after, mem[k], b1, bW, bw);
		fprintf(mo, " \"%s\": {\"clip\": {\"frames_over_1cm\": %d, \"worst_cm\": %.1f, \"worst_frame\": %d}, \"physics\": {\"frames_over_1cm\": %d, \"worst_cm\": %.1f, \"worst_frame\": %d}},\n",
				names[k], a1, aW * 100, aw, b1, bW * 100, bw);
		printf("A4 %-19s clip: %3d frames over 1 cm, worst %5.1f cm (frame %d) | physics: %3d frames, worst %5.1f cm (frame %d)\n",
			   names[k], a1, aW * 100, aw, b1, bW * 100, bw);
	}
	float sh = 0, sm = 0, mh = 0, mm = 0; int nh = 0, nm = 0;
	for (int f = 0; f < nf; ++f)
	{
		sh += stray_her[f]; mh = std::max(mh, stray_her[f]); ++nh;
		if (cut_i < 0 || f < cut_i) { sm += stray_him[f]; mm = std::max(mm, stray_him[f]); ++nm; }
	}
	fprintf(mo, " \"stray_from_clip_cm\": {\"her_mean_of_worst_part\": %.1f, \"her_max\": %.1f, \"him_before_cut_mean\": %.1f, \"him_before_cut_max\": %.1f},\n",
			100 * sh / nh, 100 * mh, nm ? 100 * sm / nm : 0, 100 * mm);
	fprintf(mo, " \"per_frame\": [\n");
	for (int f = 0; f < nf; ++f)
		fprintf(mo, "  [%d, %.2f, %.2f, %.2f, %.2f, %.2f, %.2f, %.2f, %.2f]%s\n", f + f0, before[f].cross * 100, after[f].cross * 100, before[f].self * 100,
				after[f].self * 100, before[f].floor * 100, after[f].floor * 100, stray_her[f] * 100, stray_him[f] * 100, f + 1 < nf ? "," : "");
	fprintf(mo, " ],\n \"per_frame_columns\": [\"frame\", \"cross_clip_cm\", \"cross_physics_cm\", \"self_clip_cm\", \"self_physics_cm\", \"floor_clip_cm\", \"floor_physics_cm\", \"her_stray_cm\", \"him_stray_cm\"]\n}\n");
	fclose(mo);
	printf("A4 stray from clip: her mean %.1f cm, max %.1f cm; him before the cut mean %.1f cm, max %.1f cm\n", 100 * sh / nh, 100 * mh, nm ? 100 * sm / nm : 0, 100 * mm);

	UnregisterTypes();
	delete Factory::sInstance;
	Factory::sInstance = nullptr;
	return 0;
}
