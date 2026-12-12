import { subDays, subHours } from 'date-fns'
import { APP_CONFIG, DEMO_ACCOUNTS } from '../../config'
import type {
  AppNotification,
  Claim,
  ContactInfo,
  Item,
  ItemSecret,
  MatchRecord,
  Profile,
} from '../../types'
import { createCategoryIllustration } from '../illustrations'

export interface DemoStoreState {
  currentUserId: string | null
  profiles: Profile[]
  items: Item[]
  secrets: ItemSecret[]
  claims: Claim[]
  contacts: ContactInfo[]
  notifications: AppNotification[]
  matches: MatchRecord[]
  archivedReturnedCount: number
  archivedReturnHoursTotal: number
  archivedReturnSamples: number
}

function isoHoursAgo(hours: number): string {
  return subHours(new Date(), hours).toISOString()
}

function isoDaysAgo(days: number): string {
  return subDays(new Date(), days).toISOString()
}

export function createSeedState(): DemoStoreState {
  const aarav = DEMO_ACCOUNTS[0]
  const meera = DEMO_ACCOUNTS[1]
  const security = DEMO_ACCOUNTS[2]

  const profiles: Profile[] = [
    {
      id: 'user-aarav',
      full_name: aarav.fullName,
      avatar_url: null,
      role: aarav.role,
      email: aarav.email,
    },
    {
      id: 'user-meera',
      full_name: meera.fullName,
      avatar_url: null,
      role: meera.role,
      email: meera.email,
    },
    {
      id: 'user-security',
      full_name: security.fullName,
      avatar_url: null,
      role: security.role,
      email: security.email,
    },
  ]

  const items: Item[] = [
    // 1. Aarav's Found item with 1 pending claim from Meera (Claim to review = 1)
    {
      id: 'item-01',
      owner_id: 'user-aarav',
      type: 'found',
      status: 'found',
      title: 'Sony WH-CH520 Wireless Headphones',
      description:
        'Black over-ear headphones found near the quiet reading desks on the 2nd floor.',
      category: 'Electronics',
      location: 'Library',
      location_detail: '2nd floor quiet zone, table 14',
      occurred_at: isoHoursAgo(18),
      photos: [createCategoryIllustration('Electronics', 'Sony Headphones')],
      verification_question:
        'What sticker or charm is attached to the left earcup or headband?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoHoursAgo(17),
    },
    // 2. Meera's Found item claimed & approved for Aarav (Approved claim awaiting handover = 1)
    {
      id: 'item-02',
      owner_id: 'user-meera',
      type: 'found',
      status: 'claimed',
      title: 'Casio fx-991EX Scientific Calculator',
      description:
        'Found after the morning Engineering Mathematics lecture in the front row.',
      category: 'Electronics',
      location: 'Block A',
      location_detail: 'Room A-204, front bench',
      occurred_at: isoDaysAgo(1),
      photos: [createCategoryIllustration('Electronics', 'Casio fx-991EX')],
      verification_question:
        'What initials or roll number is written inside the sliding cover?',
      handover_method: 'direct',
      held_at_desk: false,
      created_at: isoHoursAgo(22),
    },
    // 3. Aarav's Returned item (Returned item = 1)
    {
      id: 'item-03',
      owner_id: 'user-aarav',
      type: 'found',
      status: 'returned',
      title: 'Blue Insulated Metal Water Bottle',
      description:
        '750ml matte navy bottle left beside the bleachers near the basketball court.',
      category: 'Others',
      location: 'Sports Ground',
      location_detail: 'Basketball court bleachers',
      occurred_at: isoDaysAgo(4),
      photos: [createCategoryIllustration('Others', 'Metal Bottle')],
      verification_question:
        'Which club logo sticker is on the bottom half of the bottle?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoDaysAgo(4),
    },
    // 4. Meera's Found item with a rejected claim
    {
      id: 'item-04',
      owner_id: 'user-meera',
      type: 'found',
      status: 'found',
      title: 'Apple USB-C MacBook Charger 67W',
      description:
        'White power adapter with braided cable left plugged into a wall outlet.',
      category: 'Electronics',
      location: 'Canteen',
      location_detail: 'Corner charging booth near coffee counter',
      occurred_at: isoDaysAgo(2),
      photos: [createCategoryIllustration('Electronics', 'USB-C Charger')],
      verification_question:
        'What color tape or band is wrapped near the USB-C plug?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoDaysAgo(2),
    },
    // 5. Security Desk Found item with a withdrawn claim by Aarav
    {
      id: 'item-05',
      owner_id: 'user-security',
      type: 'found',
      status: 'found',
      title: 'Silver Keychain with Two Keys',
      description:
        'Turned in at the Main Gate booth after evening dispersal.',
      category: 'Others',
      location: 'Parking',
      location_detail: 'Two-wheeler bay row C',
      occurred_at: isoDaysAgo(3),
      photos: [createCategoryIllustration('Others', 'Keychain & Keys')],
      verification_question:
        'What emblem or tag shape is on the metal keyring?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoDaysAgo(3),
    },
    // 6. Meera's Found item with a pending claim from Aarav
    {
      id: 'item-06',
      owner_id: 'user-meera',
      type: 'found',
      status: 'found',
      title: 'Data Structures & Algorithms Textbook',
      description:
        'Paperback textbook with light pencil highlights found on a lab workbench.',
      category: 'Books',
      location: 'Block B',
      location_detail: 'CS Lab 3, station 12',
      occurred_at: isoDaysAgo(1),
      photos: [createCategoryIllustration('Books', 'DSA Textbook')],
      verification_question:
        'What is written on the sticky note inside the back cover?',
      handover_method: 'direct',
      held_at_desk: false,
      created_at: isoHoursAgo(20),
    },
    // 7. ID Card (Found, redacted photo publicly)
    {
      id: 'item-07',
      owner_id: 'user-security',
      type: 'found',
      status: 'found',
      title: 'Student Campus ID Card (2nd Year CSE)',
      description:
        'Found near the biometric turnstile and deposited safely at Security Desk.',
      category: 'ID Cards',
      location: 'Main Gate',
      location_detail: 'Visitor entry turnstile',
      occurred_at: isoHoursAgo(10),
      photos: [createCategoryIllustration('ID Cards', 'Student ID')],
      verification_question:
        'What is the last 4 digits of the ID number and your hostel block?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoHoursAgo(9),
    },
    // 8. Lost ID Card
    {
      id: 'item-08',
      owner_id: 'user-meera',
      type: 'lost',
      status: 'lost',
      title: 'Library Smart Card & Bus Pass Holder',
      description:
        'Clear plastic sleeve containing library smart card lost between lunch and seminar.',
      category: 'ID Cards',
      location: 'Admin Block',
      location_detail: 'Scholarship counter hallway',
      occurred_at: isoDaysAgo(2),
      photos: [createCategoryIllustration('ID Cards', 'Library Card')],
      verification_question:
        'What color lanyard clip is attached to the sleeve?',
      handover_method: 'security_desk',
      held_at_desk: false,
      created_at: isoDaysAgo(2),
    },
    // 9. Lost Electronics (matches item-01 potential keywords/location)
    {
      id: 'item-09',
      owner_id: 'user-meera',
      type: 'lost',
      status: 'lost',
      title: 'Black Wireless Over-Ear Headphones',
      description:
        'Misplaced my black Sony headphones while packing up after afternoon study.',
      category: 'Electronics',
      location: 'Library',
      location_detail: '2nd floor study tables',
      occurred_at: isoHoursAgo(20),
      photos: [createCategoryIllustration('Electronics', 'Lost Headphones')],
      verification_question:
        'Describe the small vinyl sticker on the earcup.',
      handover_method: 'security_desk',
      held_at_desk: false,
      created_at: isoHoursAgo(19),
    },
    // 10. Clothing - Found
    {
      id: 'item-10',
      owner_id: 'user-aarav',
      type: 'found',
      status: 'found',
      title: 'Charcoal Zip-Up College Hoodie (Size M)',
      description:
        'Left on the back of a seat in row G after the tech talk.',
      category: 'Clothing',
      location: 'Auditorium',
      location_detail: 'Row G, seat 18',
      occurred_at: isoDaysAgo(2),
      photos: [createCategoryIllustration('Clothing', 'Charcoal Hoodie')],
      verification_question:
        'What small item was inside the right-hand pocket?',
      handover_method: 'security_desk',
      held_at_desk: false,
      created_at: isoDaysAgo(2),
    },
    // 11. Books - Lost
    {
      id: 'item-11',
      owner_id: 'user-aarav',
      type: 'lost',
      status: 'lost',
      title: 'Spiral-Bound Physics Lab Manual',
      description:
        'Orange cover lab record notebook with graph sheets inside.',
      category: 'Books',
      location: 'Block A',
      location_detail: 'Physics lab corridor lockers',
      occurred_at: isoDaysAgo(3),
      photos: [createCategoryIllustration('Books', 'Physics Manual')],
      verification_question:
        'What experiment number is flagged with a blue bookmark?',
      handover_method: 'direct',
      held_at_desk: false,
      created_at: isoDaysAgo(3),
    },
    // 12. Clothing - Returned
    {
      id: 'item-12',
      owner_id: 'user-security',
      type: 'found',
      status: 'returned',
      title: 'White Chemistry Lab Coat',
      description:
        'Folded lab coat turned in after afternoon practicals.',
      category: 'Clothing',
      location: 'Block B',
      location_detail: 'Chemistry wing, bench 4',
      occurred_at: isoDaysAgo(6),
      photos: [createCategoryIllustration('Clothing', 'Lab Coat')],
      verification_question:
        'What name is embroidered on the chest pocket?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoDaysAgo(6),
    },
    // 13. Electronics - Returned
    {
      id: 'item-13',
      owner_id: 'user-meera',
      type: 'found',
      status: 'returned',
      title: 'SanDisk 64GB USB Flash Drive',
      description:
        'Found plugged into the presentation podium after seminar.',
      category: 'Electronics',
      location: 'Auditorium',
      location_detail: 'Stage podium USB hub',
      occurred_at: isoDaysAgo(7),
      photos: [createCategoryIllustration('Electronics', 'USB Flash Drive')],
      verification_question:
        'What is the name of the top-level project folder on the drive?',
      handover_method: 'direct',
      held_at_desk: false,
      created_at: isoDaysAgo(7),
    },
    // 14. ID Cards - Returned
    {
      id: 'item-14',
      owner_id: 'user-security',
      type: 'found',
      status: 'returned',
      title: 'Hostel Mess Card & Room Key Tag',
      description:
        'Dropped near the hostel gate register and held safely at Security Desk.',
      category: 'ID Cards',
      location: 'Hostel',
      location_detail: 'Block C entrance desk',
      occurred_at: isoDaysAgo(5),
      photos: [createCategoryIllustration('ID Cards', 'Mess Card')],
      verification_question:
        'What is your hostel room number and mess slot?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoDaysAgo(5),
    },
    // 15. Books - Returned
    {
      id: 'item-15',
      owner_id: 'user-meera',
      type: 'lost',
      status: 'returned',
      title: 'Clean Code Paperback Book',
      description:
        'Left on an outdoor table near the juice stall.',
      category: 'Books',
      location: 'Canteen',
      location_detail: 'Outdoor shaded tables',
      occurred_at: isoDaysAgo(8),
      photos: [createCategoryIllustration('Books', 'Clean Code')],
      verification_question:
        'What bookmark is placed around chapter 6?',
      handover_method: 'direct',
      held_at_desk: false,
      created_at: isoDaysAgo(8),
    },
    // 16. Others - Found
    {
      id: 'item-16',
      owner_id: 'user-security',
      type: 'found',
      status: 'found',
      title: 'Black Folding Compact Umbrella',
      description:
        'Left in the umbrella stand outside the reference section.',
      category: 'Others',
      location: 'Library',
      location_detail: 'Main entrance umbrella rack',
      occurred_at: isoDaysAgo(1),
      photos: [createCategoryIllustration('Others', 'Compact Umbrella')],
      verification_question:
        'What pattern or brand is printed on the umbrella sleeve?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoDaysAgo(1),
    },
    // 17. Clothing - Lost
    {
      id: 'item-17',
      owner_id: 'user-meera',
      type: 'lost',
      status: 'lost',
      title: 'Olive Green Windbreaker Jacket',
      description:
        'Left on the bench near the cricket nets during evening practice.',
      category: 'Clothing',
      location: 'Sports Ground',
      location_detail: 'Cricket practice nets',
      occurred_at: isoDaysAgo(2),
      photos: [createCategoryIllustration('Clothing', 'Olive Jacket')],
      verification_question:
        'What pin badge is clipped to the left collar?',
      handover_method: 'direct',
      held_at_desk: false,
      created_at: isoDaysAgo(2),
    },
    // 18. ID Cards - Found (Security Desk)
    {
      id: 'item-18',
      owner_id: 'user-security',
      type: 'found',
      status: 'found',
      title: 'Metro Transit Smart Card in Blue Sleeve',
      description:
        'Picked up from the shuttle drop-off kerb at Main Gate.',
      category: 'ID Cards',
      location: 'Main Gate',
      location_detail: 'Shuttle stop bay',
      occurred_at: isoDaysAgo(1),
      photos: [createCategoryIllustration('ID Cards', 'Transit Card')],
      verification_question:
        'What sticker is on the back of the card sleeve?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoDaysAgo(1),
    },
    // 19. Books - Found
    {
      id: 'item-19',
      owner_id: 'user-aarav',
      type: 'found',
      status: 'found',
      title: 'Hardcover Sketchbook & Fineliner Pouch',
      description:
        'Black A5 sketchbook found near the Admin Block stone benches.',
      category: 'Books',
      location: 'Admin Block',
      location_detail: 'Courtyard bench 2',
      occurred_at: isoHoursAgo(30),
      photos: [createCategoryIllustration('Books', 'A5 Sketchbook')],
      verification_question:
        'What is sketched on the very first page?',
      handover_method: 'direct',
      held_at_desk: false,
      created_at: isoHoursAgo(29),
    },
    // 20. Electronics - Lost
    {
      id: 'item-20',
      owner_id: 'user-aarav',
      type: 'lost',
      status: 'lost',
      title: 'White Wireless Earbuds Charging Case',
      description:
        'Lost only the charging case (no earbuds inside) near bike parking.',
      category: 'Electronics',
      location: 'Parking',
      location_detail: 'Gate 2 bicycle stands',
      occurred_at: isoDaysAgo(4),
      photos: [createCategoryIllustration('Electronics', 'Earbuds Case')],
      verification_question:
        'What protective silicone case color or engraving is on the lid?',
      handover_method: 'security_desk',
      held_at_desk: false,
      created_at: isoDaysAgo(4),
    },
    // 21. Clothing - Found
    {
      id: 'item-21',
      owner_id: 'user-meera',
      type: 'found',
      status: 'found',
      title: 'Dark Blue Baseball Cap',
      description:
        'Left on the gym locker bench after morning workout.',
      category: 'Clothing',
      location: 'Sports Ground',
      location_detail: 'Indoor gym changing room',
      occurred_at: isoDaysAgo(3),
      photos: [createCategoryIllustration('Clothing', 'Baseball Cap')],
      verification_question:
        'What text or logo is stitched on the side panel?',
      handover_method: 'security_desk',
      held_at_desk: false,
      created_at: isoDaysAgo(3),
    },
    // 22. Others - Lost
    {
      id: 'item-22',
      owner_id: 'user-meera',
      type: 'lost',
      status: 'lost',
      title: 'Tortoiseshell Reading Glasses in Hard Case',
      description:
        'Dark brown glasses inside a grey felt hard case.',
      category: 'Others',
      location: 'Library',
      location_detail: 'Periodicals reading room',
      occurred_at: isoDaysAgo(5),
      photos: [createCategoryIllustration('Others', 'Reading Glasses')],
      verification_question:
        'What optical store name is printed on the microfiber cloth inside?',
      handover_method: 'direct',
      held_at_desk: false,
      created_at: isoDaysAgo(5),
    },
    // 23. ID Cards - Found
    {
      id: 'item-23',
      owner_id: 'user-aarav',
      type: 'found',
      status: 'found',
      title: 'Faculty / Staff Visitor Badge #412',
      description:
        'Found near the Block A elevator lobby and handed to Security.',
      category: 'ID Cards',
      location: 'Block A',
      location_detail: 'Ground floor elevator lobby',
      occurred_at: isoDaysAgo(3),
      photos: [createCategoryIllustration('ID Cards', 'Visitor Badge')],
      verification_question:
        'What department name is printed under the photo?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoDaysAgo(3),
    },
    // 24. Books - Found
    {
      id: 'item-24',
      owner_id: 'user-security',
      type: 'found',
      status: 'found',
      title: 'Engineering Mechanics Reference Book',
      description:
        'Left inside the hostel common study lounge overnight.',
      category: 'Books',
      location: 'Hostel',
      location_detail: 'Common reading room',
      occurred_at: isoDaysAgo(4),
      photos: [createCategoryIllustration('Books', 'Mechanics Book')],
      verification_question:
        'What name and semester is written on the title page?',
      handover_method: 'security_desk',
      held_at_desk: true,
      created_at: isoDaysAgo(4),
    },
    // 25. Others - Found
    {
      id: 'item-25',
      owner_id: 'user-meera',
      type: 'found',
      status: 'found',
      title: 'Matte Black Stainless Steel Lunchbox',
      description:
        'Two-tier insulated lunchbox left near the billing counter.',
      category: 'Others',
      location: 'Canteen',
      location_detail: 'North counter tray rack',
      occurred_at: isoHoursAgo(14),
      photos: [createCategoryIllustration('Others', 'Lunchbox')],
      verification_question:
        'What color fabric carry strap is on the pouch?',
      handover_method: 'direct',
      held_at_desk: false,
      created_at: isoHoursAgo(13),
    },
  ]

  const secrets: ItemSecret[] = items.map((item) => {
    const ownerProfile = profiles.find((p) => p.id === item.owner_id)!
    const overrides: Record<
      string,
      { private_details: string; expected_answer: string }
    > = {
      'item-01': {
        private_details:
          'Small white crescent moon vinyl sticker on the left earcup; slight scuff on right hinge.',
        expected_answer: 'White crescent moon sticker on the left earcup.',
      },
      'item-02': {
        private_details:
          'Written with blue permanent marker inside lid: A.S. / 22CS104.',
        expected_answer: 'Initials A.S. and roll number 22CS104 inside lid.',
      },
      'item-03': {
        private_details:
          'Robotics Club gear sticker near base, tiny dent on lid rim.',
        expected_answer: 'Robotics Club sticker at the bottom.',
      },
      'item-04': {
        private_details: 'Neon green electrical tape band near USB-C tip.',
        expected_answer: 'Neon green tape wrapped near the plug.',
      },
      'item-05': {
        private_details: 'Brass compass charm with one silver and one copper key.',
        expected_answer: 'Brass compass charm on the keyring.',
      },
      'item-06': {
        private_details:
          'Yellow sticky note inside back cover: "Review Dijkstra & Heap".',
        expected_answer: 'Yellow sticky note saying Review Dijkstra & Heap.',
      },
      'item-07': {
        private_details: 'ID ending 4819, Hostel Block B.',
        expected_answer: '4819 and Hostel Block B.',
      },
    }

    const custom = overrides[item.id]
    return {
      item_id: item.id,
      private_details:
        custom?.private_details ??
        `Distinctive mark noted at ${item.location} (${item.location_detail ?? 'campus'}).`,
      expected_answer:
        custom?.expected_answer ??
        'Specific personal mark matching the item description.',
      contact_method:
        item.handover_method === 'security_desk' ? 'security_desk' : 'email',
      contact_value:
        item.handover_method === 'security_desk'
          ? APP_CONFIG.securityPickupPoint.label
          : ownerProfile.email,
    }
  })

  // 6 claims in different states:
  // 1. pending on Aarav's item-01 -> Aarav sees 1 claim to review
  // 2. approved on Meera's item-02 (Aarav is claimant) -> Aarav sees 1 approved claim awaiting handover
  // 3. approved + returned on Aarav's item-03 -> Aarav sees 1 returned item
  // 4. rejected on Meera's item-04
  // 5. withdrawn on Security's item-05
  // 6. pending on Meera's item-06 (Aarav is claimant)
  const claims: Claim[] = [
    {
      id: 'claim-01',
      item_id: 'item-01',
      claimant_id: 'user-meera',
      answer:
        'There is a small white crescent moon sticker on the left earcup and a tiny scuff on the hinge.',
      proof_photo: null,
      status: 'pending',
      reject_reason: null,
      handover_code: null,
      created_at: isoHoursAgo(5),
      decided_at: null,
      contact_method: 'security_desk',
      contact_value: APP_CONFIG.securityPickupPoint.label,
    },
    {
      id: 'claim-02',
      item_id: 'item-02',
      claimant_id: 'user-aarav',
      answer: 'My initials A.S. and roll 22CS104 are written inside the sliding cover.',
      proof_photo: null,
      status: 'approved',
      reject_reason: null,
      handover_code: '482915',
      created_at: isoHoursAgo(16),
      decided_at: isoHoursAgo(12),
      contact_method: 'email',
      contact_value: aarav.email,
    },
    {
      id: 'claim-03',
      item_id: 'item-03',
      claimant_id: 'user-meera',
      answer: 'It has the Robotics Club gear sticker on the lower half.',
      proof_photo: null,
      status: 'approved',
      reject_reason: null,
      handover_code: '739204',
      created_at: isoDaysAgo(4),
      decided_at: isoDaysAgo(3),
      contact_method: 'security_desk',
      contact_value: APP_CONFIG.securityPickupPoint.label,
    },
    {
      id: 'claim-04',
      item_id: 'item-04',
      claimant_id: 'user-aarav',
      answer: 'I think it had a blue cable tie on it.',
      proof_photo: null,
      status: 'rejected',
      reject_reason:
        'The tape color near the USB-C plug did not match the item turned in.',
      handover_code: null,
      created_at: isoDaysAgo(2),
      decided_at: isoDaysAgo(1),
      contact_method: 'security_desk',
      contact_value: APP_CONFIG.securityPickupPoint.label,
    },
    {
      id: 'claim-05',
      item_id: 'item-05',
      claimant_id: 'user-aarav',
      answer: 'Found my spare keys in my hostel drawer, withdrawing this claim.',
      proof_photo: null,
      status: 'withdrawn',
      reject_reason: null,
      handover_code: null,
      created_at: isoDaysAgo(3),
      decided_at: isoDaysAgo(2),
      contact_method: 'security_desk',
      contact_value: APP_CONFIG.securityPickupPoint.label,
    },
    {
      id: 'claim-06',
      item_id: 'item-06',
      claimant_id: 'user-aarav',
      answer: 'Yellow sticky note inside back cover reminding to review Dijkstra & Heap.',
      proof_photo: null,
      status: 'pending',
      reject_reason: null,
      handover_code: null,
      created_at: isoHoursAgo(8),
      decided_at: null,
      contact_method: 'email',
      contact_value: aarav.email,
    },
  ]

  // Contacts unlocked only for approved claims
  const contacts: ContactInfo[] = [
    // claim-02 approved: Aarav <-> Meera
    {
      id: 'contact-01',
      claim_id: 'claim-02',
      user_id: 'user-meera',
      method: 'email',
      value: meera.email,
    },
    {
      id: 'contact-02',
      claim_id: 'claim-02',
      user_id: 'user-aarav',
      method: 'email',
      value: aarav.email,
    },
    // claim-03 approved: Aarav <-> Meera (Security Desk)
    {
      id: 'contact-03',
      claim_id: 'claim-03',
      user_id: 'user-aarav',
      method: 'security_desk',
      value: APP_CONFIG.securityPickupPoint.label,
    },
    {
      id: 'contact-04',
      claim_id: 'claim-03',
      user_id: 'user-meera',
      method: 'security_desk',
      value: APP_CONFIG.securityPickupPoint.label,
    },
  ]

  const notifications: AppNotification[] = [
    {
      id: 'notif-01',
      user_id: 'user-aarav',
      type: 'new_claim',
      title: 'New verification claim to review',
      body: 'Meera Nair answered your verification question for Sony WH-CH520 Wireless Headphones.',
      item_id: 'item-01',
      claim_id: 'claim-01',
      read: false,
      created_at: isoHoursAgo(5),
    },
    {
      id: 'notif-02',
      user_id: 'user-aarav',
      type: 'claim_approved',
      title: 'Claim approved! Ready for handover',
      body: 'Your claim for Casio fx-991EX Scientific Calculator was approved. Use handover code 482915.',
      item_id: 'item-02',
      claim_id: 'claim-02',
      read: false,
      created_at: isoHoursAgo(12),
    },
    {
      id: 'notif-03',
      user_id: 'user-aarav',
      type: 'item_returned',
      title: 'Item safely returned',
      body: 'Blue Insulated Metal Water Bottle has been confirmed as returned.',
      item_id: 'item-03',
      claim_id: 'claim-03',
      read: true,
      created_at: isoDaysAgo(3),
    },
    {
      id: 'notif-04',
      user_id: 'user-meera',
      type: 'new_claim',
      title: 'New verification claim to review',
      body: 'Aarav Sharma submitted a claim for Data Structures & Algorithms Textbook.',
      item_id: 'item-06',
      claim_id: 'claim-06',
      read: false,
      created_at: isoHoursAgo(8),
    },
    {
      id: 'notif-05',
      user_id: 'user-meera',
      type: 'possible_match',
      title: 'Possible match found',
      body: 'Sony WH-CH520 Wireless Headphones at Library matches your lost headphones report.',
      item_id: 'item-01',
      claim_id: null,
      read: false,
      created_at: isoHoursAgo(17),
    },
  ]

  const matches: MatchRecord[] = [
    {
      id: 'match-01',
      lost_id: 'item-09',
      found_id: 'item-01',
      score: 88,
      reasons: ['Same category', 'Same location', 'Same day', '2 matching keywords'],
      created_at: isoHoursAgo(17),
    },
  ]

  return {
    currentUserId: 'user-aarav',
    profiles,
    items,
    secrets,
    claims,
    contacts,
    notifications,
    matches,
    archivedReturnedCount: items.filter((i) => i.status === 'returned').length,
    archivedReturnHoursTotal: 0,
    archivedReturnSamples: 0,
  }
}
