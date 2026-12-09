// scratch: what the boot block puts on window before the classic scripts run
declare const THREE: typeof import('three');
declare const EffectComposer: any;
declare const RenderPass: any;
declare const UnrealBloomPass: any;
declare const ShaderPass: any;
declare const OutputPass: any;
declare const Peer: any; // PeerJS from a CDN
// one declaration teaches the checker the codebase's extension idiom: inside Object.assign(Player, {...}) `this` is Player plus the new members
interface ObjectConstructor { assign<T extends object, U>(target: T, source: U & ThisType<T & U>): T & U; }
// the game's own Touch singleton shadows the DOM's Touch constructor in a classic script; tell the checker which one is meant
