import { chromium } from 'playwright'

const BASE = 'http://localhost:3001'

async function run() {
  const browser = await chromium.launch({ headless: true })
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await ctx.newPage()

  await page.goto(BASE)
  await page.waitForSelector('textarea')

  const results = []

  // expectOutcome: 'red' | 'amber' | 'navigate'
  async function testInput(label, input, expectOutcome) {
    const ta = page.locator('textarea').first()
    await ta.fill('')
    await ta.fill(input)

    await page.locator('button:has-text("Continue")').click()
    await page.waitForTimeout(400)

    const redWarning = await page.locator('p.text-red-700').count()
    const amberWarning = await page.locator('p.text-amber-700').count()
    const warningText = await page.locator('p.text-red-700, p.text-amber-700').first().textContent().catch(() => null)

    // 'navigate' → question heading changed (moved away from q1_topic)
    const heading = await page.locator('h2').first().textContent().catch(() => '')
    const navigated = !heading.includes('What do you want to find out')

    let passed = false
    if (expectOutcome === 'red') passed = redWarning > 0
    else if (expectOutcome === 'amber') passed = amberWarning > 0
    else if (expectOutcome === 'navigate') passed = navigated

    results.push({ label, input, passed, warningText: warningText?.trim() ?? '(none)', navigated })

    await page.goto(BASE)
    await page.waitForSelector('textarea')
  }

  // --- Test cases ---
  await testInput('abcde (sequential alphabet)',     'abcde',                                'red')
  await testInput('qwert (keyboard row)',             'qwert',                                'red')
  await testInput('aaaaa (repeated chars)',           'aaaaa',                                'red')
  await testInput('bcdfg (no vowels, 5 chars)',       'bcdfg',                                'red')
  await testInput('abc (too short → amber)',          'abc',                                  'amber')
  await testInput('Valid research sentence',          'Why do users churn after onboarding?', 'navigate')

  await browser.close()

  console.log('\n=== Nonsense Detection Results ===\n')
  for (const r of results) {
    const icon = r.passed ? '✅' : '❌'
    console.log(`${icon} ${r.label}`)
    console.log(`   input: "${r.input}"`)
    console.log(`   warning shown: "${r.warningText}"`)
    if (r.navigated) console.log(`   → navigated to next step`)
    console.log()
  }
  const failed = results.filter(r => !r.passed)
  if (failed.length === 0) {
    console.log('VERDICT: PASS — all cases behaved as expected')
  } else {
    console.log(`VERDICT: FAIL — ${failed.length} case(s) failed`)
    process.exit(1)
  }
}

run().catch(e => { console.error(e); process.exit(1) })
