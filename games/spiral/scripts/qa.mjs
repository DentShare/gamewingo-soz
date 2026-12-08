import {runActionPilot} from '../../../scripts/qa-action-pilots.mjs';
await runActionPilot('spiral',4192+Number(process.env.WINGO_QA_PORT_OFFSET||0));
