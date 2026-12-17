# Copy and states

## Voice

- Sentence case everywhere. No title case, no ALL CAPS.
- Plain verbs. Say what the person does or what happens: "Send consent link", not "Initiate verification".
- Short. Titles 6 words or fewer. Helper text is one sentence. Buttons 1 to 3 words.
- The person is "you" only in helper text. Customers are named ("the customer").
- No filler or cheer: not "Oops!", "Awesome!", "Please kindly". No exclamation marks.
- Errors do not apologise and are never vague: say what is wrong and how to fix it.
- Keep names stable. The same action has the same name on the button, the toast and the success page ("Create lead", "Lead created").
- Use the company's words from the LOS spec: lead, application, KYC, PD (personal discussion), sanction, disbursement. Spell out PD the first time on a screen.

## Writing patterns

| Situation | Pattern | Example |
|---|---|---|
| Page title | Question or instruction | "Who is the customer?" |
| Helper | What and why, one sentence | "Add the name and verify the phone number." |
| Button | Exact action | "Send OTP", "Create lead" |
| Field error | What is wrong + fix | "Enter a 10-digit mobile number." |
| Success title | Past tense of the action | "Lead created" |
| Success next step | "Next up:" + stage + owner | "Next up: Application login. This lead is assigned to you." |
| Empty | Why empty + one action | "No tasks waiting. New leads you create will show up here." |
| Offline | Plain fact + reassurance | "Offline. Changes will sync." |
| Confirm | Action + consequence | "Discard this draft? You will lose the details you entered." |

## State matrix (every screen must define all of these)

| State | What to show |
|---|---|
| Default | The normal screen, primary button disabled until valid |
| Loading | 2 to 4 skeleton bars for lists and cards. Button with `is-loading` for actions |
| Empty | `los-empty` with one sentence and one action |
| Error (field) | `has-error` input plus `los-err` under it |
| Error (action failed) | A warn or danger tag in the card plus a soft Retry button. Keep entered data |
| Error (no network) | Warn tag "Offline", disable network steps, keep the draft |
| Success | Green round check, ID, next step, one button |
| Locked | Grey read-only values with a Verified tag, no inputs |
| Not allowed | The action is hidden for that role. If they opened it by link, show "You do not have access to this." with a Back button |
| Expired | Warn tag and the action to refresh ("Resend OTP", "Send a new link") |

## Validation messages

| Field | Rule | Message |
|---|---|---|
| Name | At least 3 letters | "Enter at least 3 letters." |
| Phone | 10 digits | "Enter a 10-digit mobile number." |
| OTP | 6 digits | "Enter the 6-digit OTP." |
| Pincode | 6 digits, serviceable | "Enter a 6-digit pincode." / "We do not serve this pincode yet." |
| Amount | Within product limits | "Enter an amount between ₹1,00,000 and ₹1,00,00,000." |
| Required choice | Nothing selected | "Choose one option." |
| Date | Valid and not in the future (DOB) | "Enter a valid date." |

Use the real limits from the product configuration. Do not invent limits.

## Sensitive data in copy

- Never print a full Aadhaar, PAN, bank account or card number in text, a toast or an error message.
- Say "Aadhaar ending 4821", not the full number.
- Do not mention religion, caste or health unless the spec says the field is required.
