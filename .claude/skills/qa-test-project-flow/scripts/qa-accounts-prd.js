// PRD variant of qa-accounts.js: target org by name and role by code (no `like` user needed),
// persona list owner by email. Existing users (e.g. a real distributor admin) are only added
// to the switcher, never modified.
// Usage (from merchsmith-backend):
//   GOOGLE_APPLICATION_CREDENTIALS=~/.config/gcloud/adc-prd.json doppler run -p merchsmith-backend -c prd -- \
//     env NODE_PATH=$PWD/node_modules node ../.claude/skills/qa-test-project-flow/scripts/qa-accounts-prd.js \
//     '<owner email>' '[{"alias","email","name","org","role"}|{"alias","email"}]'
const open = require('./db.js');
const crypto = require('crypto');
const { initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

(async () => {
  const p = await open();
  try {
    const owner = process.argv[2];
    const specs = JSON.parse(process.argv[3]);
    if (!getApps().length) initializeApp(process.env.GCP_PROJECT_ID ? { projectId: process.env.GCP_PROJECT_ID } : undefined);
    const auth = getAuth();
    const out = [];
    for (const s of specs) {
      let u = await p.users.findUnique({ where: { email: s.email } });
      if (!u) {
        if (!s.org || !s.role) throw new Error(`${s.email} does not exist: org and role are required`);
        const org = await p.organisations.findFirst({ where: { name: s.org, archived_at: null } });
        if (!org) throw new Error(`org ${s.org} not found`);
        const role = await p.roles.findFirst({ where: { code: s.role, distributor_environment_id: null } });
        if (!role) throw new Error(`role ${s.role} not found`);
        const globalSupplier = org.type === 'supplier' && !org.distributor_environment_id;
        let uid;
        try { uid = (await auth.getUserByEmail(s.email)).uid; }
        catch (e) {
          if (e.code !== 'auth/user-not-found') throw e;
          uid = crypto.randomUUID();
          await auth.createUser({ uid, email: s.email, password: crypto.randomBytes(18).toString('base64url'), displayName: s.name, emailVerified: true });
        }
        u = await p.users.create({ data: {
          auth_user_id: uid, email: s.email, full_name: s.name, status: 'active', organisation_id: org.id,
          distributor_environment_id: globalSupplier ? null : org.distributor_environment_id } });
        if (globalSupplier) {
          await p.user_roles.create({ data: { user_id: u.id, role_id: role.id } });
        } else {
          const m = await p.user_environment_memberships.create({ data: {
            user_id: u.id, distributor_environment_id: org.distributor_environment_id, organisation_id: org.id,
            status: 'active', is_default: true } });
          await p.user_environment_membership_roles.create({ data: { user_environment_membership_id: m.id, role_id: role.id } });
        }
      }
      out.push({ alias: s.alias, email: s.email, id: u.id });
    }
    const plat = await p.users.findUnique({ where: { email: owner } });
    const md = plat.metadata || {};
    const list = Array.isArray(md.dev_persona_accounts) ? md.dev_persona_accounts : [];
    for (const o of out) if (!list.some((x) => x.user_id === o.id)) list.push({ user_id: o.id, alias: o.alias });
    await p.users.update({ where: { id: plat.id }, data: { metadata: { ...md, dev_persona_accounts: list } } });
    console.log(JSON.stringify(out));
  } finally { await p.$close(); process.exit(0); }
})().catch((e) => { console.error(e.message); process.exit(1); });
