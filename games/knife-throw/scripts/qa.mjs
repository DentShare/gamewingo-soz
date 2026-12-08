import {runActionPilot} from '../../../scripts/qa-action-pilots.mjs';
await runActionPilot('knife-throw',4193+Number(process.env.WINGO_QA_PORT_OFFSET||0));
