/**
 * Firebase Firestore & Storage Security Rules tests.
 * Run against the Firebase Local Emulator Suite (requires Java 21+):
 *   firebase emulators:exec --only firestore,storage "npm run test:security"
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'editoreall-rules-test',
    firestore: {
      rules: fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8'),
    },
  });

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'portfolio', 'pub-1'), { title: 'Published Work', published: true });
    await setDoc(doc(db, 'portfolio', 'draft-1'), { title: 'Draft Work', published: false });
    await setDoc(doc(db, 'enquiries', 'enq-1'), { fullName: 'Private Client', status: 'New' });
    await setDoc(doc(db, 'adminUsers', 'admin-uid'), { active: true, email: 'admin@test.com' });
    await setDoc(doc(db, 'websiteSettings', 'public'), { brandName: 'editoreall' });
    await setDoc(doc(db, 'websiteSettings', 'private'), { internalFlag: true });
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

describe('Firestore Security Rules', () => {
  it('allows public reads of published portfolio & public settings only', async () => {
    const unauth = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(unauth, 'portfolio', 'pub-1')));
    await assertSucceeds(getDoc(doc(unauth, 'websiteSettings', 'public')));
    await assertFails(getDoc(doc(unauth, 'portfolio', 'draft-1')));
    await assertFails(getDoc(doc(unauth, 'websiteSettings', 'private')));
  });

  it('denies anonymous visitors from reading or writing enquiries', async () => {
    const unauth = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(unauth, 'enquiries', 'enq-1')));
    await assertFails(setDoc(doc(unauth, 'enquiries', 'new-enq'), { fullName: 'Hack' }));
  });

  it('denies non-admin authenticated users from reading enquiries', async () => {
    const regular = testEnv.authenticatedContext('user-123', { admin: false }).firestore();
    await assertFails(getDoc(doc(regular, 'enquiries', 'enq-1')));
    await assertFails(setDoc(doc(regular, 'portfolio', 'pub-1'), { title: 'Defaced' }));
  });

  it('allows verified active admin to read enquiries but still blocks direct client writes', async () => {
    const admin = testEnv.authenticatedContext('admin-uid', { admin: true }).firestore();
    await assertSucceeds(getDoc(doc(admin, 'enquiries', 'enq-1')));
    expect(await assertFails(setDoc(doc(admin, 'enquiries', 'direct-write'), { x: 1 }))).toBeUndefined();
  });
});
