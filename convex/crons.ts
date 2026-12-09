// Telemetry keeps 30 days: once a day, the older rows go, 500 a pass (a pass that finds more schedules the next at once).
import { cronJobs } from 'convex/server';
import { internal } from './_generated/api';

const crons = cronJobs();
crons.daily('telemetry retention', { hourUTC: 3, minuteUTC: 17 }, internal.retention.sweep, {});
export default crons;
