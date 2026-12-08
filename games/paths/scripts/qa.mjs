import { runPilot } from '../../../scripts/qa-new-pilots.mjs';
await runPilot('paths',4190+Number(process.env.WINGO_QA_PORT_OFFSET||0));
