import { runPilot } from '../../../scripts/qa-new-pilots.mjs';
await runPilot('penalties',4191+Number(process.env.WINGO_QA_PORT_OFFSET||0));
