# Screen spec template

Fill this in for every screen before writing code. Keep each answer short. Show it to the user. If you cannot fill a line, ask one question.

```
SCREEN: <name>
PATTERN: <wizard | work queue | case | verification | vendor task | approval | disbursement>  (from flows.md)
ROLE(S): <who sees it>   EDITS: <who may change data here>   READ-ONLY FOR: <roles>
STAGE: <stage number and name from the LOS spec>

NEXT UP
  Title: <6 words or fewer>
  Helper: <one sentence>

PRIMARY ACTION (only one)
  Label: <exact action>
  Enabled when: <exact condition>
  On press: <what is saved, where the person goes next>

FIELDS
  | Label | Component | Type / keyboard | Required | Validation | Source (typed, fetched, system) |

DATA SHOWN (read-only)
  <locked cards, summaries, IDs, masked values>

STATES
  Default / Loading / Empty / Field error / Action failed / Offline / Success / Not allowed / Expired
  <one line each, or "n/a" with a reason>

DRAFT AND BACK
  <what is saved, what Back does>

NEXT SCREEN / HAND-OFF
  <which screen, which stage, who owns the case after this>

COMPONENTS USED
  <class names from components.css; list anything composed>
```

## Example (abbreviated)

```
SCREEN: Customer (quick lead step 2)
PATTERN: wizard
ROLE(S): BM, FSO   EDITS: BM, FSO   READ-ONLY FOR: everyone else
STAGE: 0 Lead

NEXT UP
  Title: Who is the customer?
  Helper: Add the name and verify the phone number.

PRIMARY ACTION
  Label: Continue
  Enabled when: name has 3+ letters, phone has 10 digits, phone is Verified
  On press: saves draft, goes to step 3

FIELDS
  | Customer name | los-input | text, autocomplete=name | yes | 3+ letters | typed |
  | Mobile number (+91) | los-input | numeric, maxlength 10 | yes | 10 digits | typed |
  | Verify phone | verification card (los-seg) | consent link or OTP | yes | must be Verified | system |
...
```
