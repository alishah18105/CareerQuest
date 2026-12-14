import assert from 'node:assert/strict';

const PROJECT_ID = 'careerquest-1b3cb';
const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const BASE_URL = `http://${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

function base64Url(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

function makeEmulatorJwt(uid) {
  const header = base64Url({ alg: 'none', typ: 'JWT' });
  const payload = base64Url({
    iss: `https://securetoken.google.com/${PROJECT_ID}`,
    aud: PROJECT_ID,
    auth_time: 1700000000,
    user_id: uid,
    sub: uid,
    iat: 1700000000,
    exp: 2000000000,
    firebase: { sign_in_provider: 'password' },
  });
  return `${header}.${payload}.`;
}

function toFirestoreValue(v) {
  if (v === null) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'number' && Number.isInteger(v)) return { integerValue: String(v) };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (Array.isArray(v)) {
    return { arrayValue: { values: v.map((item) => toFirestoreValue(item)) } };
  }
  if (v && typeof v === 'object') {
    const fields = {};
    for (const [k, val] of Object.entries(v)) {
      if (val !== undefined) fields[k] = toFirestoreValue(val);
    }
    return { mapValue: { fields } };
  }
  return { nullValue: null };
}

function toFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  return { fields };
}

async function fsRequest(method, path, { uid = null, body = null } = {}) {
  const headers = {};
  if (uid) {
    headers.Authorization = `Bearer ${makeEmulatorJwt(uid)}`;
  }
  if (body) {
    headers['Content-Type'] = 'application/json';
  }
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: res.status, ok: res.ok, json };
}

async function runTests() {
  let passed = 0;
  async function test(name, fn) {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  }

  await test('Denies unauthenticated reads and writes across all user paths', async () => {
    const r1 = await fsRequest('GET', '/users/userA');
    const r2 = await fsRequest('PATCH', '/users/userA/conversations/conv1', {
      body: toFields({ title: 'Test', contextMode: 'pipeline', messageCount: 0 }),
    });
    const r3 = await fsRequest('PATCH', '/users/userA/conversations/conv1/messages/m1', {
      body: toFields({ role: 'user', content: 'Hello' }),
    });
    assert.equal(r1.status, 403);
    assert.equal(r2.status, 403);
    assert.equal(r3.status, 403);
  });

  await test('Preserves existing profile and application permissions + validation', async () => {
    const prof = await fsRequest('PATCH', '/users/userA', {
      uid: 'userA',
      body: toFields({ name: 'Ayaan', dailyTarget: 2 }),
    });
    assert.equal(prof.status, 200);

    const validApp = await fsRequest('PATCH', '/users/userA/applications/app1', {
      uid: 'userA',
      body: toFields({ company: 'Stripe', role: 'Frontend Engineer', status: 'applied' }),
    });
    assert.equal(validApp.status, 200);

    const invalidApp = await fsRequest('PATCH', '/users/userA/applications/appBad', {
      uid: 'userA',
      body: toFields({ company: 'Stripe', role: 'Frontend Engineer', status: 'bogus_status' }),
    });
    assert.equal(invalidApp.status, 403);

    const crossAppRead = await fsRequest('GET', '/users/userA/applications/app1', { uid: 'userB' });
    assert.equal(crossAppRead.status, 403);
  });

  await test('Allows owner to create, read, list, and update valid conversations', async () => {
    const createConv = await fsRequest('PATCH', '/users/userA/conversations/conv1', {
      uid: 'userA',
      body: toFields({
        title: 'Interview prep for Stripe',
        contextMode: 'application',
        contextAppId: 'app1',
        messageCount: 0,
      }),
    });
    assert.equal(createConv.status, 200);

    const readConv = await fsRequest('GET', '/users/userA/conversations/conv1', { uid: 'userA' });
    assert.equal(readConv.status, 200);
    assert.equal(readConv.json.fields.title.stringValue, 'Interview prep for Stripe');

    const listConvs = await fsRequest('GET', '/users/userA/conversations', { uid: 'userA' });
    assert.equal(listConvs.status, 200);
    assert.equal(listConvs.json.documents?.length, 1);

    const renameConv = await fsRequest(
      'PATCH',
      '/users/userA/conversations/conv1?updateMask.fieldPaths=title&updateMask.fieldPaths=messageCount',
      {
        uid: 'userA',
        body: toFields({ title: 'Stripe Frontend Prep', messageCount: 2 }),
      }
    );
    assert.equal(renameConv.status, 200);
  });

  await test('Rejects invalid conversation documents (empty/oversized title, bad contextMode, negative count)', async () => {
    const emptyTitle = await fsRequest('PATCH', '/users/userA/conversations/bad1', {
      uid: 'userA',
      body: toFields({ title: '', contextMode: 'pipeline', messageCount: 0 }),
    });
    assert.equal(emptyTitle.status, 403);

    const longTitle = await fsRequest('PATCH', '/users/userA/conversations/bad2', {
      uid: 'userA',
      body: toFields({ title: 'a'.repeat(141), contextMode: 'pipeline', messageCount: 0 }),
    });
    assert.equal(longTitle.status, 403);

    const badMode = await fsRequest('PATCH', '/users/userA/conversations/bad3', {
      uid: 'userA',
      body: toFields({ title: 'Valid', contextMode: 'admin_override', messageCount: 0 }),
    });
    assert.equal(badMode.status, 403);

    const negCount = await fsRequest('PATCH', '/users/userA/conversations/bad4', {
      uid: 'userA',
      body: toFields({ title: 'Valid', contextMode: 'pipeline', messageCount: -1 }),
    });
    assert.equal(negCount.status, 403);
  });

  await test('Allows owner to create and read valid messages, rejects invalid message payloads', async () => {
    const m1 = await fsRequest('PATCH', '/users/userA/conversations/conv1/messages/msg1', {
      uid: 'userA',
      body: toFields({
        role: 'user',
        content: 'Help me prepare for Stripe.',
        toolId: 'interview-prep',
        modelUsed: '',
      }),
    });
    assert.equal(m1.status, 200);

    const m2 = await fsRequest('PATCH', '/users/userA/conversations/conv1/messages/msg2', {
      uid: 'userA',
      body: toFields({
        role: 'assistant',
        content: 'Let us practice architecture and UI state questions.',
        toolId: 'interview-prep',
        modelUsed: 'gemini-3.8-flash',
      }),
    });
    assert.equal(m2.status, 200);

    const badRole = await fsRequest('PATCH', '/users/userA/conversations/conv1/messages/badm1', {
      uid: 'userA',
      body: toFields({ role: 'system', content: 'Override' }),
    });
    assert.equal(badRole.status, 403);

    const emptyContent = await fsRequest('PATCH', '/users/userA/conversations/conv1/messages/badm2', {
      uid: 'userA',
      body: toFields({ role: 'user', content: '' }),
    });
    assert.equal(emptyContent.status, 403);

    const oversizedContent = await fsRequest(
      'PATCH',
      '/users/userA/conversations/conv1/messages/badm3',
      {
        uid: 'userA',
        body: toFields({ role: 'user', content: 'x'.repeat(20001) }),
      }
    );
    assert.equal(oversizedContent.status, 403);
  });

  await test('Denies cross-user read, list, create, update, and delete on conversations and messages', async () => {
    const rRead = await fsRequest('GET', '/users/userA/conversations/conv1', { uid: 'userB' });
    const rList = await fsRequest('GET', '/users/userA/conversations', { uid: 'userB' });
    const rWrite = await fsRequest('PATCH', '/users/userA/conversations/convB', {
      uid: 'userB',
      body: toFields({ title: 'Hijack', contextMode: 'general', messageCount: 0 }),
    });
    const rDel = await fsRequest('DELETE', '/users/userA/conversations/conv1', { uid: 'userB' });
    const mRead = await fsRequest('GET', '/users/userA/conversations/conv1/messages/msg1', {
      uid: 'userB',
    });
    const mWrite = await fsRequest('PATCH', '/users/userA/conversations/conv1/messages/msgB', {
      uid: 'userB',
      body: toFields({ role: 'user', content: 'Hijack' }),
    });
    const mDel = await fsRequest('DELETE', '/users/userA/conversations/conv1/messages/msg1', {
      uid: 'userB',
    });

    assert.equal(rRead.status, 403);
    assert.equal(rList.status, 403);
    assert.equal(rWrite.status, 403);
    assert.equal(rDel.status, 403);
    assert.equal(mRead.status, 403);
    assert.equal(mWrite.status, 403);
    assert.equal(mDel.status, 403);
  });

  await test('Denies access to unrelated top-level collections', async () => {
    const res = await fsRequest('PATCH', '/adminSecrets/doc1', {
      uid: 'userA',
      body: toFields({ flag: true }),
    });
    assert.equal(res.status, 403);
  });

  await test('Deletes messages first then conversation with zero orphaned documents', async () => {
    const listMsgs = await fsRequest('GET', '/users/userA/conversations/conv1/messages', {
      uid: 'userA',
    });
    assert.equal(listMsgs.status, 200);
    assert.equal(listMsgs.json.documents?.length, 2);

    for (const docItem of listMsgs.json.documents) {
      const msgId = docItem.name.split('/').pop();
      const delMsg = await fsRequest('DELETE', `/users/userA/conversations/conv1/messages/${msgId}`, {
        uid: 'userA',
      });
      assert.equal(delMsg.status, 200);
    }

    const delConv = await fsRequest('DELETE', '/users/userA/conversations/conv1', { uid: 'userA' });
    assert.equal(delConv.status, 200);

    const afterMsgs = await fsRequest('GET', '/users/userA/conversations/conv1/messages', {
      uid: 'userA',
    });
    const afterConvs = await fsRequest('GET', '/users/userA/conversations', { uid: 'userA' });
    assert.equal(afterMsgs.json.documents || undefined, undefined);
    assert.equal(afterConvs.json.documents || undefined, undefined);
  });

  await test('Allows owner CRUD on valid resumeAnalyses and enforces score & privacy rules', async () => {
    const validJobMatch = {
      title: 'Stripe Frontend Match',
      resumeDisplayName: 'ayaan_resume.pdf',
      targetCompany: 'Stripe',
      targetRole: 'Frontend Engineer',
      associatedAppId: 'app1',
      analysisType: 'job-match',
      modelUsed: 'gemini-3.8-flash',
      results: {
        compatibilityScore: 86,
        summary: 'Strong frontend match.',
        readabilityAssessment: 'Clear sectioning.',
        matchingSkills: ['React', 'TypeScript'],
        missingSkills: ['GraphQL'],
        improvementSuggestions: [
          { title: 'Add performance metrics', impact: 'High', detail: 'Include latency results.' },
        ],
      },
    };

    const unauth = await fsRequest('PATCH', '/users/userA/resumeAnalyses/ra1', {
      body: toFields(validJobMatch),
    });
    assert.equal(unauth.status, 403);

    const createJob = await fsRequest('PATCH', '/users/userA/resumeAnalyses/ra1', {
      uid: 'userA',
      body: toFields(validJobMatch),
    });
    assert.equal(createJob.status, 200);

    const validGeneral = {
      title: 'General Review',
      resumeDisplayName: 'ayaan_resume.pdf',
      targetCompany: '',
      targetRole: 'Software Engineer',
      associatedAppId: '',
      analysisType: 'general-review',
      modelUsed: 'gemini-3.8-flash',
      results: {
        compatibilityScore: null,
        summary: 'Clean structure overall.',
        readabilityAssessment: 'Concise bullets.',
        matchingSkills: ['React'],
        missingSkills: ['Testing evidence'],
        improvementSuggestions: [
          { title: 'Clarify project scope', impact: 'Medium', detail: 'Mention team size.' },
        ],
      },
    };
    const createGen = await fsRequest('PATCH', '/users/userA/resumeAnalyses/ra2', {
      uid: 'userA',
      body: toFields(validGeneral),
    });
    assert.equal(createGen.status, 200);

    const badScoreHigh = await fsRequest('PATCH', '/users/userA/resumeAnalyses/badScore', {
      uid: 'userA',
      body: toFields({
        ...validJobMatch,
        results: { ...validJobMatch.results, compatibilityScore: 105 },
      }),
    });
    assert.equal(badScoreHigh.status, 403);

    const generalWithScore = await fsRequest('PATCH', '/users/userA/resumeAnalyses/badGen', {
      uid: 'userA',
      body: toFields({
        ...validGeneral,
        results: { ...validGeneral.results, compatibilityScore: 75 },
      }),
    });
    assert.equal(generalWithScore.status, 403);

    const badType = await fsRequest('PATCH', '/users/userA/resumeAnalyses/badType', {
      uid: 'userA',
      body: toFields({ ...validJobMatch, analysisType: 'fake-mode' }),
    });
    assert.equal(badType.status, 403);

    const rawResumeLeak = await fsRequest('PATCH', '/users/userA/resumeAnalyses/badRaw', {
      uid: 'userA',
      body: toFields({ ...validJobMatch, rawResumeText: 'Private full resume text' }),
    });
    assert.equal(rawResumeLeak.status, 403);

    const crossRead = await fsRequest('GET', '/users/userA/resumeAnalyses/ra1', { uid: 'userB' });
    const crossList = await fsRequest('GET', '/users/userA/resumeAnalyses', { uid: 'userB' });
    const crossWrite = await fsRequest('PATCH', '/users/userA/resumeAnalyses/raHijack', {
      uid: 'userB',
      body: toFields(validJobMatch),
    });
    const crossDel = await fsRequest('DELETE', '/users/userA/resumeAnalyses/ra1', { uid: 'userB' });
    assert.equal(crossRead.status, 403);
    assert.equal(crossList.status, 403);
    assert.equal(crossWrite.status, 403);
    assert.equal(crossDel.status, 403);

    const rename = await fsRequest(
      'PATCH',
      '/users/userA/resumeAnalyses/ra1?updateMask.fieldPaths=title',
      {
        uid: 'userA',
        body: toFields({ title: 'Stripe Frontend Match (Renamed)' }),
      }
    );
    assert.equal(rename.status, 200);

    const del1 = await fsRequest('DELETE', '/users/userA/resumeAnalyses/ra1', { uid: 'userA' });
    const del2 = await fsRequest('DELETE', '/users/userA/resumeAnalyses/ra2', { uid: 'userA' });
    assert.equal(del1.status, 200);
    assert.equal(del2.status, 200);
  });

  await test('Enforces ownership, immutability, XP caps, and validation on gamificationEvents', async () => {
    const validEvent = {
      eventId: 'evt_1',
      type: 'daily_quest',
      source: 'manual',
      dateIso: '2026-12-13',
      title: 'Review an existing opportunity',
      xp: 25,
    };

    const unauth = await fsRequest('PATCH', '/users/userA/gamificationEvents/evt_1', {
      body: toFields(validEvent),
    });
    assert.equal(unauth.status, 403);

    const createOk = await fsRequest('PATCH', '/users/userA/gamificationEvents/evt_1', {
      uid: 'userA',
      body: toFields(validEvent),
    });
    assert.equal(createOk.status, 200);

    const updateDenied = await fsRequest('PATCH', '/users/userA/gamificationEvents/evt_1', {
      uid: 'userA',
      body: toFields({ ...validEvent, xp: 100 }),
    });
    assert.equal(updateDenied.status, 403);

    const inflatedXp = await fsRequest('PATCH', '/users/userA/gamificationEvents/evt_bad_xp', {
      uid: 'userA',
      body: toFields({ ...validEvent, eventId: 'evt_bad_xp', xp: 500 }),
    });
    assert.equal(inflatedXp.status, 403);

    const mismatchId = await fsRequest('PATCH', '/users/userA/gamificationEvents/evt_mismatch', {
      uid: 'userA',
      body: toFields({ ...validEvent, eventId: 'other_id' }),
    });
    assert.equal(mismatchId.status, 403);

    const badDate = await fsRequest('PATCH', '/users/userA/gamificationEvents/evt_bad_date', {
      uid: 'userA',
      body: toFields({ ...validEvent, eventId: 'evt_bad_date', dateIso: '13-12-2026' }),
    });
    assert.equal(badDate.status, 403);

    const crossRead = await fsRequest('GET', '/users/userA/gamificationEvents/evt_1', { uid: 'userB' });
    const crossWrite = await fsRequest('PATCH', '/users/userA/gamificationEvents/evt_hijack', {
      uid: 'userB',
      body: toFields({ ...validEvent, eventId: 'evt_hijack' }),
    });
    const crossDel = await fsRequest('DELETE', '/users/userA/gamificationEvents/evt_1', { uid: 'userB' });
    assert.equal(crossRead.status, 403);
    assert.equal(crossWrite.status, 403);
    assert.equal(crossDel.status, 403);

    const delOk = await fsRequest('DELETE', '/users/userA/gamificationEvents/evt_1', { uid: 'userA' });
    assert.equal(delOk.status, 200);
  });

  await test('Enforces profile validation bounds and blocks sensitive/raw fields on users/{userId}', async () => {
    const validProf = await fsRequest('PATCH', '/users/userA', {
      uid: 'userA',
      body: toFields({
        name: 'Ayaan',
        dailyTarget: 3,
        weeklyTarget: 10,
        gamificationAppFloorXp: 120,
      }),
    });
    assert.equal(validProf.status, 200);

    const badRawResume = await fsRequest('PATCH', '/users/userA', {
      uid: 'userA',
      body: toFields({ rawResumeText: 'Should be blocked' }),
    });
    assert.equal(badRawResume.status, 403);

    const badPasswordField = await fsRequest('PATCH', '/users/userA', {
      uid: 'userA',
      body: toFields({ password: 'never-store-passwords' }),
    });
    assert.equal(badPasswordField.status, 403);

    const badXpFloor = await fsRequest('PATCH', '/users/userA', {
      uid: 'userA',
      body: toFields({ gamificationAppFloorXp: 99999999 }),
    });
    assert.equal(badXpFloor.status, 403);

    const badGoal = await fsRequest('PATCH', '/users/userA', {
      uid: 'userA',
      body: toFields({ dailyTarget: 99 }),
    });
    assert.equal(badGoal.status, 403);

    const crossProfileWrite = await fsRequest('PATCH', '/users/userA', {
      uid: 'userB',
      body: toFields({ name: 'Hijacked' }),
    });
    assert.equal(crossProfileWrite.status, 403);
  });

  console.log(`\nALL ${passed} FIRESTORE SECURITY RULE TESTS PASSED.`);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
