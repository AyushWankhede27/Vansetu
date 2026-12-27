import { resetDemoStore } from './store';

const state = resetDemoStore();
console.log(
  `VanSetu demo store reset at ${state.meta.lastResetAt} (${state.users.length} users, ${state.applications.length} applications, ${state.documentVersions.length} document versions).`
);
