/**
 * Server-side Supabase seed script (uses SUPABASE_SECRET_KEY, never client env).
 * Usage:
 *   VITE_SUPABASE_URL=... SUPABASE_SECRET_KEY=... npm run seed
 */
import { createClient } from '@supabase/supabase-js'
import { subDays, subHours } from 'date-fns'

const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim()
const secretKey = process.env.SUPABASE_SECRET_KEY?.trim()
const demoPassword =
  process.env.VITE_DEMO_PASSWORD?.trim() || 'CampusFind#Demo2026'

if (!supabaseUrl || !secretKey) {
  console.error(
    'Missing VITE_SUPABASE_URL or SUPABASE_SECRET_KEY environment variables.',
  )
  process.exit(1)
}

const admin = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const DEMO_USERS = [
  {
    key: 'aarav',
    email: 'aarav@poornima.edu.in',
    full_name: 'Aarav Sharma',
    role: 'student' as const,
  },
  {
    key: 'meera',
    email: 'meera@poornima.edu.in',
    full_name: 'Meera Nair',
    role: 'student' as const,
  },
  {
    key: 'security',
    email: 'security@poornima.edu.in',
    full_name: 'Campus Security Desk',
    role: 'security' as const,
  },
]

async function ensureUser(u: (typeof DEMO_USERS)[number]): Promise<string> {
  const { data: listData } = await admin.auth.admin.listUsers({ perPage: 200 })
  const existing = listData.users.find(
    (usr) => usr.email?.toLowerCase() === u.email.toLowerCase(),
  )

  let userId = existing?.id
  if (!userId) {
    const { data, error } = await admin.auth.admin.createUser({
      email: u.email,
      password: demoPassword,
      email_confirm: true,
      user_metadata: { full_name: u.full_name },
    })
    if (error || !data.user) {
      throw new Error(`Failed creating ${u.email}: ${error?.message}`)
    }
    userId = data.user.id
  } else {
    await admin.auth.admin.updateUserById(userId, {
      email: u.email,
      password: demoPassword,
      email_confirm: true,
      user_metadata: { full_name: u.full_name },
    })
  }

  await admin.from('profiles').upsert({
    id: userId,
    full_name: u.full_name,
    role: u.role,
    email: u.email,
  })

  return userId
}

async function main() {
  console.log('Seeding CampusFind demo users and data...')
  const userIds = new Map<string, string>()
  for (const u of DEMO_USERS) {
    const id = await ensureUser(u)
    userIds.set(u.key, id)
  }

  const aaravId = userIds.get('aarav')!
  const meeraId = userIds.get('meera')!
  const securityId = userIds.get('security')!

  const { count } = await admin
    .from('items')
    .select('id', { count: 'exact', head: true })
  if ((count ?? 0) > 0) {
    console.log(`Database already has ${count} items; skipping duplicate seed.`)
    return
  }

  const seedItems = [
    {
      ref: 'item-01',
      owner_id: aaravId,
      type: 'found',
      status: 'found',
      title: 'Sony WH-CH520 Wireless Headphones',
      description:
        'Black over-ear headphones found near the quiet reading desks on the 2nd floor.',
      category: 'Electronics',
      location: 'Library',
      location_detail: '2nd floor quiet zone, table 14',
      occurred_at: subHours(new Date(), 18).toISOString(),
      verification_question:
        'What sticker or charm is attached to the left earcup or headband?',
      handover_method: 'security_desk',
      held_at_desk: true,
      expected_answer: 'White crescent moon sticker on the left earcup.',
      private_details: 'Small white crescent moon vinyl sticker on left earcup.',
    },
    {
      ref: 'item-02',
      owner_id: meeraId,
      type: 'found',
      status: 'claimed',
      title: 'Casio fx-991EX Scientific Calculator',
      description:
        'Found after the morning Engineering Mathematics lecture in the front row.',
      category: 'Electronics',
      location: 'Block A',
      location_detail: 'Room A-204, front bench',
      occurred_at: subDays(new Date(), 1).toISOString(),
      verification_question:
        'What initials or roll number is written inside the sliding cover?',
      handover_method: 'direct',
      held_at_desk: false,
      expected_answer: 'Initials A.S. and roll number 22CS104 inside lid.',
      private_details: 'Written with blue permanent marker inside lid.',
    },
    {
      ref: 'item-03',
      owner_id: aaravId,
      type: 'found',
      status: 'returned',
      title: 'Blue Insulated Metal Water Bottle',
      description:
        '750ml matte navy bottle left beside the bleachers near the basketball court.',
      category: 'Others',
      location: 'Sports Ground',
      location_detail: 'Basketball court bleachers',
      occurred_at: subDays(new Date(), 4).toISOString(),
      verification_question:
        'Which club logo sticker is on the bottom half of the bottle?',
      handover_method: 'security_desk',
      held_at_desk: true,
      expected_answer: 'Robotics Club sticker at the bottom.',
      private_details: 'Robotics Club gear sticker near base.',
    },
    {
      ref: 'item-07',
      owner_id: securityId,
      type: 'found',
      status: 'found',
      title: 'Student Campus ID Card (2nd Year CSE)',
      description:
        'Found near the biometric turnstile and deposited safely at Security Desk.',
      category: 'ID Cards',
      location: 'Main Gate',
      location_detail: 'Visitor entry turnstile',
      occurred_at: subHours(new Date(), 10).toISOString(),
      verification_question:
        'What is the last 4 digits of the ID number and your hostel block?',
      handover_method: 'security_desk',
      held_at_desk: true,
      expected_answer: '4819 and Hostel Block B.',
      private_details: 'ID ending 4819, Hostel Block B.',
    },
  ]

  const insertedByRef = new Map<string, string>()
  for (const row of seedItems) {
    const { data: created, error } = await admin
      .from('items')
      .insert({
        owner_id: row.owner_id,
        type: row.type,
        status: row.status,
        title: row.title,
        description: row.description,
        category: row.category,
        location: row.location,
        location_detail: row.location_detail,
        occurred_at: row.occurred_at,
        photos: [],
        verification_question: row.verification_question,
        handover_method: row.handover_method,
        held_at_desk: row.held_at_desk,
      })
      .select('id')
      .single()

    if (error || !created) {
      throw new Error(`Failed inserting ${row.title}: ${error?.message}`)
    }
    insertedByRef.set(row.ref, created.id as string)

    await admin.from('item_secrets').insert({
      item_id: created.id,
      private_details: row.private_details,
      expected_answer: row.expected_answer,
      contact_method:
        row.handover_method === 'security_desk' ? 'security_desk' : 'email',
      contact_value:
        row.handover_method === 'security_desk'
          ? 'Security Desk, Main Gate, 9am-6pm'
          : 'meera@poornima.edu.in',
    })
  }

  // Seed pending claim on item-01 for Aarav to review
  const item1Id = insertedByRef.get('item-01')!
  await admin.from('claims').insert({
    item_id: item1Id,
    claimant_id: meeraId,
    answer: 'White crescent moon sticker on the left earcup.',
    status: 'pending',
    contact_method: 'security_desk',
    contact_value: 'Security Desk, Main Gate, 9am-6pm',
  })

  // Seed approved claim on item-02 for Aarav awaiting handover
  const item2Id = insertedByRef.get('item-02')!
  const { data: approvedClaim } = await admin
    .from('claims')
    .insert({
      item_id: item2Id,
      claimant_id: aaravId,
      answer: 'Initials A.S. and roll 22CS104 inside sliding cover.',
      status: 'approved',
      contact_method: 'email',
      contact_value: 'aarav@poornima.edu.in',
      decided_at: subHours(new Date(), 12).toISOString(),
    })
    .select('id')
    .single()

  if (approvedClaim?.id) {
    await admin.from('claim_codes').insert({
      claim_id: approvedClaim.id,
      handover_code: '482915',
    })
    await admin.from('contacts').insert([
      {
        claim_id: approvedClaim.id,
        user_id: meeraId,
        method: 'email',
        value: 'meera@poornima.edu.in',
      },
      {
        claim_id: approvedClaim.id,
        user_id: aaravId,
        method: 'email',
        value: 'aarav@poornima.edu.in',
      },
    ])
  }

  const seededReturnedCount = seedItems.filter(
    (item) => item.status === 'returned',
  ).length
  await admin
    .from('campus_metrics')
    .upsert({
      id: 1,
      reunited_count: seededReturnedCount,
      total_return_hours: 0,
      return_samples: 0,
    })

  console.log('Seed completed successfully.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
