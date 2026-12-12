/**
 * Live Supabase RLS & Security Verification Script.
 * Proves:
 *   1. A claimant cannot read item_secrets (expected_answer) or contacts before approval.
 *   2. A claimant cannot self-approve their own claim.
 *   3. A non-college email cannot sign up.
 *
 * Usage:
 *   VITE_SUPABASE_URL=... VITE_SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SECRET_KEY=... npm run verify:rls
 */
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim()
const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const secretKey = process.env.SUPABASE_SECRET_KEY?.trim()
const demoPassword =
  process.env.VITE_DEMO_PASSWORD?.trim() || 'CampusFind#Demo2026'

if (!supabaseUrl || !publishableKey || !secretKey) {
  console.error(
    'Set VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SECRET_KEY to run live RLS verification.',
  )
  process.exit(1)
}

const admin = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const aaravClient = createClient(supabaseUrl, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const meeraClient = createClient(supabaseUrl, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const anonClient = createClient(supabaseUrl, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function main() {
  // Check 3: Non-college email cannot sign up
  const { error: signupErr } = await anonClient.auth.signUp({
    email: `outsider-${Date.now()}@gmail.com`,
    password: 'Password123!',
  })
  if (!signupErr) {
    throw new Error(
      'Expected non-college email signup to be rejected by hook/trigger.',
    )
  }
  console.log('PASS [3]: Non-college email signup rejected:', signupErr.message)

  // Sign in seeded accounts
  const { data: aaravAuth, error: aErr } =
    await aaravClient.auth.signInWithPassword({
      email: 'aarav@poornima.edu.in',
      password: demoPassword,
    })
  assert.ifError(aErr)
  if (!aaravAuth.user) throw new Error('Missing Aarav auth user.')

  const { error: mErr } = await meeraClient.auth.signInWithPassword({
    email: 'meera@poornima.edu.in',
    password: demoPassword,
  })
  assert.ifError(mErr)

  // Create test item as Aarav with private expected_answer
  const { data: testItem, error: itemErr } = await aaravClient
    .from('items')
    .insert({
      owner_id: aaravAuth.user.id,
      type: 'found',
      status: 'found',
      title: 'RLS Security Probe Item',
      description: 'Temporary item created by verify-rls script.',
      category: 'Others',
      location: 'Library',
      occurred_at: new Date().toISOString(),
      photos: [],
      verification_question: 'What secret word is taped underneath?',
      handover_method: 'direct',
    })
    .select('id')
    .single()
  assert.ifError(itemErr)
  if (!testItem) throw new Error('Failed to create RLS probe item.')

  const { error: secErr } = await aaravClient.from('item_secrets').insert({
    item_id: testItem.id,
    private_details: 'Hidden probe mark',
    expected_answer: 'TOP_SECRET_PROBE_ANSWER',
    contact_method: 'email',
    contact_value: 'aarav@poornima.edu.in',
  })
  assert.ifError(secErr)

  try {
    // Submit claim as Meera
    const { data: claim, error: claimErr } = await meeraClient.rpc(
      'submit_claim',
      {
        p_item_id: testItem.id,
        p_answer: 'Guessing',
        p_proof_photo: null,
        p_contact_method: 'phone',
        p_contact_value: '+91 90000 00000',
      },
    )
    assert.ifError(claimErr)

    // Check 1a: Claimant cannot read expected_answer from item_secrets
    const { data: leakedSecrets } = await meeraClient
      .from('item_secrets')
      .select('expected_answer')
      .eq('item_id', testItem.id)
    assert.equal(
      leakedSecrets?.length ?? 0,
      0,
      'Claimant must NOT be able to read item_secrets.expected_answer',
    )

    // Check 1b: Claimant cannot read contacts before approval
    const { data: leakedContacts } = await meeraClient
      .from('contacts')
      .select('*')
      .eq('claim_id', (claim as { id: string }).id)
    assert.equal(
      leakedContacts?.length ?? 0,
      0,
      'Claimant must NOT be able to read contacts before approval',
    )
    console.log(
      'PASS [1]: Claimant cannot read expected_answer or contacts before approval.',
    )

    // Check 2a: Claimant cannot approve own claim via RPC
    const { error: selfApproveRpcErr } = await meeraClient.rpc('decide_claim', {
      p_claim_id: (claim as { id: string }).id,
      p_decision: 'approved',
    })
    assert.ok(
      selfApproveRpcErr,
      'Claimant must NOT be able to approve their own claim via RPC.',
    )

    // Check 2b: Claimant cannot directly UPDATE claims.status
    const { data: directUpdate } = await meeraClient
      .from('claims')
      .update({ status: 'approved' })
      .eq('id', (claim as { id: string }).id)
      .select('status')
    assert.equal(
      directUpdate?.length ?? 0,
      0,
      'Claimant must NOT be able to UPDATE claims.status directly.',
    )
    console.log('PASS [2]: Claimant cannot self-approve their own claim.')
  } finally {
    await admin.from('items').delete().eq('id', testItem.id)
  }

  console.log('All RLS security verification checks passed!')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
