# Hydra Infirmary — Phase One

## Infirmary — medical records & checkups (member)

### Create your dossier

Open The Infirmary → Medical records. Select Create record beside one of your linked characters. Add personal history, intake information, allergies, past injuries, surgeries, medications, augmentations and other agreed fictional observations. Unknown, Not disclosed and Not applicable are valid answers. Do not enter real member health information.

### Grant medical access

Open your dossier and Grant access. Choose a registered practitioner and either General medical records or Sensitive clinical history. Sensitive sexual, reproductive and mental health history is separate. Staff status alone does not grant access. Revoke access whenever needed; prior entries remain in your record.

### Arrange a checkup

Open Checkups and Request checkup. Select your recorded character, a practitioner, appointment time and reason. Field / house calls are available before construction; the examination room is selectable after it is built. A practitioner accepts or declines the request. Appointments do not automatically share your history.

### Review findings

After an accepted checkup, an authorized practitioner can propose examination findings. Open your dossier to approve or decline the proposed entry. Approved notes retain their date, author, source and certainty. Add an amendment to correct a historical entry rather than replacing it. These entries do not yet apply combat, treatment or reproductive changes.

## Infirmary — construction & practitioners (staff)

### Establish the facility

Command staff open The Infirmary → Development. Every room starts at level zero. Open Blueprint to configure base material quantities, construction hours and maximum level. The next level multiplies base quantities by its target level. Construct the examination room first; other rooms require it. Confirm construction to debit Household Stores. Refresh after the expected completion time; the server records the completed level and construction history.

### Appoint clinicians

Open Practitioners, Register practitioner, choose an approved linked character and record their specialty. This is a separate medical appointment, not an automatic permission from a character job or website role. Deactivating a practitioner removes clinical access. No medical qualification XP is awarded in this release.

### Conduct checkups

The patient requests an appointment and grants the appropriate record category. The practitioner accepts the checkup in Checkups, performs the RP scene, and selects Record examination. Choose a category, source or certainty, and enter agreed observations. Submit for the patient's approval. Complete the appointment when the scene ends. Accepted and completed appointments can receive follow-up findings while access remains active.

### Construction versus clinical capabilities

Only field and examination-room checkups are operational in this release. The other departments may be built and upgraded, but do not unlock treatment, surgery, laboratory automation, inpatient recovery or reproductive interventions yet. Medical entries are historical records, not mechanical changes to character health.

## Deployment and checks

Back up MySQL, run npm run setup:local from server, restart the Windows API and deploy the matching frontend. Migration 180 creates empty clinical tables and unbuilt room definitions. No existing reproduction or character records are modified. Verify construction stock deductions and rollback on shortage; attempt a second build while a room is in progress; refresh after due time. Verify with separate patient, practitioner, unrelated member and command sessions; revoke each access scope and confirm direct API reads/writes fail. Confirm an examination does not change HP or reproduction. Run root and server tests and configured MySQL integration. Do not roll back by deleting medical tables.

## Later phases

Persistent diagnoses, treatment proposals, medications, professional progression, equipment, recovery ticks, laboratory investigations and reproduction integrations remain outside this first release. Sensitive history is fictional and optional. Room costs are initial configurable game values; no real-world clinical advice is encoded.

## Initial examinations, follow-ups and combat treatment

From Checkups, accept the appointment and choose Open checkup form. The first approved comprehensive examination establishes the baseline; later appointments use the focused follow-up form. Review the sections and enter agreed fictional findings. Previously approved general history may prefill stable fields, but new measurements must be recorded afresh. Registered practitioners may book and document their own checkups; this does not authorize self-treatment. Combat conditions are divided into active and treated history, with search and pagination. Only an independent practitioner with general access and an accepted appointment can propose combat treatment; the patient approves and confirms recovery. Old self-authored notes cannot authorize recovery. Historical entries are preserved.


### Confidential sexual and reproductive checkup history

The comprehensive initial checkup includes optional Sexual health & history and Reproductive health & history sections. Follow-up checkups include a focused confidential update. These sections record fictional patient-reported history, relevant concerns, screening, prior treatments, fertility and pregnancy history. Patients may leave any field blank or enter Not disclosed. A practitioner needs separate sensitive clinical history access; the system saves confidential findings independently of general findings and the patient approves them separately. No automatic reproductive changes occur.

### Medical equipment and clinical measurements

Open The Infirmary → Equipment to browse instruments by department and review room requirements, installed quantities and available stock. In Workshop → Recipes, select the Medical equipment category and craft the desired instrument using the listed profession and station. Finished equipment enters Household Stores. Command staff install equipment from the Equipment register; a constructed room at the required level and available finished stock are necessary. Returning installed equipment restores the unit to stores. Installation history and the material ledger record transfers. No equipment is supplied automatically. Weight and physique are optional fictional observations, not calculated from character appearance. A clinical scale supports agreed measurements; reproductive equipment supports anatomy-appropriate clinical investigations. Instrument readiness is recorded now; automated diagnostics and minigames are a later phase.


### Structured examination workspace

Open an accepted checkup to use the wider examination workspace. Choose a section from the navigation or use Previous section and Next section. Vital signs use compact measurement fields with units; examination and history fields provide selectable findings and optional details. Narrative fields remain available for clinical impressions and patient descriptions. No findings are selected by default. The recorded-field counter is a progress indicator, not a requirement to answer every question. Confidential sections require separate access and retain separate approval. Save examination submits the recorded findings; navigating between sections preserves unsaved answers.


### Clinical archive

Medical records now show a compact clinical archive with category, status and practitioner search filters, eight entries per page, and a separate record viewer. Open a record to review the original findings grouped by examination section. Confidential findings remain separate records with their existing permissions. Pending findings may be approved or declined from the record viewer; permitted amendments and withdrawals remain available. No historic findings are changed.


### Interactive diagnostic instruments

Open The Infirmary → Diagnostics during an accepted checkup. Choose an installed, enabled instrument and the attending appointment. Select a clear vital-sign waveform, reproduce the blood sample's spectral signature, or align the aetheric scanner's frequency and signal strength. Record agreed patient readings and select Analyze & record. Quality below 70% is inconclusive and can be retried. Successful blood analysis consumes one Clinical analysis reagent per recorded panel; prepare reagents through Workshop recipes. The server records successful results in the existing clinical archive for patient approval (self-checkup readings are recorded as personal findings). Sessions expire after thirty minutes and cannot record twice. No diagnosis, treatment, HP change or reproductive change is applied automatically. Instrument scores measure fictional reading quality, not actual health. General blood panels exclude sensitive reproductive investigations; those remain separate confidential clinical RP.


### Clinical procedures — all medical equipment

The Clinical procedures tab now includes all 21 equipment types, filtered by department. The original vital monitor, blood analyzer and aetheric scanner remain available. Examination tables and specialist instruments use agreed observations and checklists; scales and imaging use alignment; laboratory and surgical instruments use abstract reference sequences; magitek equipment uses circuit matching. The sterilizer prepares a set for one surgical investigation. The sample cabinet registers and retrieves labeled samples for the attending appointment. The reagent station converts one moonstone and two silverleaf into four clinical analysis reagents. The medicine cabinet proposes dispensing one herbal tonic, while the recovery bed proposes admission or discharge subject to installed bed capacity. These last two actions take effect only on patient approval. Surgery and augmentation maintenance record agreed work without automatically resolving conditions. All reproductive procedures require sensitive access and save private records. The patient determines fictional findings with the practitioner. No automatic health, pregnancy or recovery changes are applied. Persistent recovery simulation and expanded prescription catalogues remain future work.


### Constructed clinical departments

Clinical procedures only lists departments with a completed room at level one or higher. Choose a constructed department to view its equipment; unbuilt rooms remain in Development. Instruments in constructed rooms still show whether installation or a higher room level is required. If no rooms have been built, the workspace links to Development.

### Laboratory specimens and investigations

Once the laboratory or reproductive suite is constructed, open Laboratory. A patient with an accepted checkup registers a labeled specimen after the sample cabinet is installed. Each specimen provides three investigation units. The attending practitioner requests a compatible test panel; the patient approves or declines the order. Processing checks the required installed instrument, consumes one sample unit and the displayed clinical analysis reagents from Household Stores, and sets a server-controlled completion time. Refresh the register after that time and record agreed findings. Results are stored in the existing clinical archive for patient approval; confidential panels require separate sensitive access. History preserves reported, declined and cancelled orders. Cancelling processing does not refund spent materials. Specimens cannot be discarded during active investigations. Existing immediate diagnostic procedures and their historical records remain separate from the new timed specimen workflow. No automatic diagnosis or treatment occurs.


### Clinical findings catalogue and measurement history

The Clinical catalogue contains seeded real-world-inspired terminology, FFXIV-inspired RP findings and Hydra-specific observations. Command staff may add, edit or disable presets and configure optional species-specific numeric reference ranges. In checkups, procedures and laboratory reports, select a finding, optionally record severity and certainty, and append it to the existing field. Custom findings can be entered without altering the shared catalogue. Measurements use standardized units where available. Historical measurements in a patient dossier compare approved numeric readings within the selected record scope. Findings are not automatic diagnoses and do not change character health. Confidential presets are excluded from general finding selectors. Reference ranges are fictional gameplay configuration, not medical advice; no real-world ranges are imposed.


### Medical storylines and staged diagnoses

Open Medical storylines to browse six seeded plot templates or offer one through an existing accepted or completed checkup. Command staff can edit or disable templates and create custom plots with two to eight stages, suggested catalogue findings, severity, record scope and accepted clinical evidence categories. Each case retains its original template snapshot. The patient accepts, declines, pauses, resumes or withdraws the storyline. The assigned independent practitioner proposes a stage outcome using a distinct approved record created after acceptance, with the appropriate scope and appointment. The patient approves or declines each stage separately. Approved stages advance the case; the final stage closes it. Outcomes may be observed, suspected, confirmed, inconclusive or ruled out, with agreed interpretation. No automatic illness, combat condition, HP, pregnancy, treatment or character changes occur. Private cases require sensitive access. Staff template permissions do not grant access to patient cases. Automated Slice of Life invitations and treatment plans are later systems.


### Optional Slice of Life development invitations

Slice of Life is disabled by default for every character. Owners can enable invitations, choose daily, weekly, fortnightly or monthly frequency, maximum severity and allowed development categories. The server generates eligible invitations when the dashboard opens and checks again every five minutes while open. Only one offered or accepted development is allowed per character, and open medical storylines suppress new invitations. The popup permits acceptance, decline or deferral for one day. Declining or disabling invitations has no character consequences. Accepted medical, vampiric and magitek opportunities can be connected to an existing accepted or completed checkup with an authorized independent practitioner, creating a normal medical storyline offer that still requires patient acceptance and stage approvals. Everyday opportunities are freeform roleplay prompts that can be completed or withdrawn. The first six nonmedical prompts cover personal, household, profession, social, positive and mystery developments. Preferences and invitations are visible only to the character owner. No automatic illness, health or character changes occur. The first offer becomes eligible after the selected interval. Disabling preferences withdraws outstanding offers; accepted opportunities can be closed separately.


### Treatments, prescriptions and recovery

Treatments & recovery provides fifteen seeded care templates tied to existing clinical finding identifiers, including supportive care, wound care, orthopedic support, infection management, confidential specialist care, aetheric restoration, augmentation maintenance and vampiric reserve support. Practitioners choose approved clinical evidence, then select a suggested treatment or custom care plan. The patient approves or declines before treatment starts. Starting checks installed equipment and consumes one required fictional supply from Household Stores, recording the ledger and a proposed medication entry. Supplies are craftable Workshop recipes, not real medication formulations. Recovery timers are gameplay review intervals, not medical advice or guaranteed healing. Once due, a practitioner links an approved follow-up record created after care starts; the patient confirms completion. Withdrawal is available at any open stage, with no automatic refund of consumed supplies. Existing combat condition resolution, admission and discharge remain separate and require their existing approvals. No automatic health changes or actual medication dosing occur.


### Repeat examinations and integrated recovery

Repeat checkups retain all initial head-to-toe, vital, specialist and confidential examination sections, plus interval history and focused findings. Current physical findings and height/weight are not copied from previous visits. In Treatments & recovery, link an optional active combat condition when proposing care. After treatment starts, Record recovery findings creates a pending clinical record linked to that exact care plan. Patient approval and the recovery interval are required before review. Confirm completion may explicitly resolve the linked combat condition when approved independent combat-treatment evidence supports it; ordinary completion leaves the condition unchanged. Newly dispensed prescriptions are recorded as approved in the archive and linked to the plan, because the patient already approved the care. Existing historical prescription decisions are preserved. Medical storyline completion, decline and withdrawal automatically synchronize linked Slice of Life invitations. Migration 204 links existing prescription records where identifiable and reconciles previously closed linked storylines.
