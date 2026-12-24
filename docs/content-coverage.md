# Content Coverage

This document distinguishes records present in the data bundle from systems that are fully playable in the web application.

## Current generated catalogue

- 46 selectable classes
- 7 selectable core ancestries
- 3,447 feat records
- all 40 APG basic traits and both 2016 Framed campaign variants
- 1,195 selectable archetype records across all supported base classes
- 2,758 spells with complete rules details and source links

## Core and early-expansion class details

All 46 generated classes are selectable. Every supported base class has a
level-20 chassis; complete class and archetype counts are maintained in
[generated content coverage](generated-content-coverage.md). The table below
retains detailed notes for the original Core and early-expansion class batch.

| Class | Status | Notes |
|---|---|---|
| Arcanist | Playable | Core chassis, exploits, and all 15 published archetypes are selectable with sourced replacement progressions and persistence. |
| Barbarian | Playable | Core chassis, rage powers, and 41 replacement archetypes are selectable. Totem Warrior is represented by the complete mutually exclusive totem rage-power families. |
| Bard | Playable | Core chassis, spellcasting, performance tracking, and all 73 published archetypes are selectable with sourced replacement progressions. |
| Cleric | Playable | Core chassis, domains, spellcasting, and all 35 published archetypes are selectable; nested domain-power replacements are applied to the chosen domains. |
| Druid | Playable | Core chassis, Nature Bond paths, spellcasting, Wild Shape tracking, and all 75 published archetypes are selectable with sourced replacement progressions. |
| Fighter | Playable | Core chassis, bonus feats, weapon groups, and all 67 published archetypes are selectable with sourced replacement progressions. |
| Monk | Playable | Core chassis and all 56 published archetypes are selectable with sourced replacement progressions. |
| Oracle | Playable | Core chassis, mysteries, revelations, spellcasting, and all 26 published archetypes are selectable with sourced replacement progressions. |
| Paladin | Playable | Core chassis, mercies, Divine Bond, spellcasting, and all 47 published archetypes are selectable with sourced replacement progressions. |
| Ranger | Playable | Core chassis, favored enemies and terrains, combat styles, Hunter's Bond, spellcasting, and all 62 published archetypes are selectable with sourced replacement progressions. |
| Rogue | Playable | Core chassis, rogue talents, and all 78 published archetypes are selectable with sourced replacement progressions. |
| Sorcerer | Playable | Core chassis, bloodlines, spellcasting, and all 13 published archetypes are selectable with sourced replacement progressions. |
| Wizard | Playable | Core chassis, schools, opposition schools, Arcane Bond, spellcasting, and all 35 published archetypes are selectable; nested school-power replacements are applied to the chosen school. |

All eleven Core Rulebook classes are playable. Arcanist and Oracle are the additional selectable classes.

## Selectable ancestries

- Human
- Dwarf
- Elf
- Gnome
- Half-elf
- Halfling
- Half-orc

## Feat coverage

The catalogue contains 3,447 feat records and covers every one of the 3,442 distinct feat names in the Archives of Nethys all-source catalogue. The five additional records preserve legacy names or source-qualified variants already used by saved characters. Structured prerequisites include abilities, base attack bonus, class and caster levels, spell access, skills, ancestry, size, worship, alignment, features, other feats and matching choices. Requirements that depend on rules the builder cannot yet evaluate remain visibly locked as manual requirements instead of being treated as satisfied. The independent all-source inventory reports zero missing feats.

## Current product systems

| System | Status |
|---|---|
| Ability scores and point buy | Playable |
| Class and ancestry selection | Playable |
| Guided level progression | Playable |
| Skills and rank budget | Playable |
| Feat eligibility and choices | Structured prerequisites are checked in the picker. Seventy-eight named-deity feat requirements for the selectable deities, including Butterfly’s Sting, Bladed Brush and Disciple of the Sword, use the character’s selected worship. Sixty-six feats also check their published alignment requirements against the character's alignment. Twelve feats check worship of a deity, a good deity, matching alignment, or alignment within one step of the deity. The builder checks 111 additional race-specific requirements for selectable non-Core ancestries and the four ancestry alternatives for three elemental feats. Class, weapon, ability, BAB and other feat requirements still apply where specified. Sylph and Undine are selectable with their published base scores, darkvision, resistances, and nine more race-specific feat requirements. Undines have a 30-foot swim speed, a racial Swim bonus, and Swim as a class skill. Half-elves and half-orcs also qualify for the relevant parent-race feats and archetypes. Tiefling is selectable with its base ability modifiers, racial skill bonuses, darkvision and three energy resistances. Drow, Tengu, Fetchling, Aphorite and Duskwalker are also selectable with their published base scores, racial skill bonuses where supported, senses, energy resistances, displayed conditional defenses and Drow spell resistance. Their 49 ancestry-specific feat records now check their published ancestry requirements, including the multiple ancestry alternatives for Shrouded in Mystery. Racial-trait gates cover the identified base features and the level-9 Fetchling shadow walk ability. Tengu and Drow proficiency applies to their supported catalogue weapons. Crystalline dust, ghost hunter, racial bite attacks and chosen racial Craft skills still require mechanical support. The Actions tab tracks daily uses of the listed base racial spell-like abilities for eleven ancestries, including level and Charisma requirements, caster level, Drow Nobility upgrades, repeatable Shadow Ghost and Fiendish Darkness upgrades. Spent uses persist in character saves and refresh with a new day. Magical Linguist and Pyromaniac replace the base Gnome spell-like pools. Gnome Trickster, Groundling, Haunted Gnome and Enhanced Gnome Magic update those pools when the character retains Gnome Magic. Fifteen feats check their Gnome Magic trait or racial spell-like ability requirements, including Shadow Magic Defense's alternate Shadowdancer path and Extraplanar Conjunction's outsider requirement. Inner Light increases the caster level of Aasimar daylight. Each distinct, level-eligible Heavenly Radiance selection expands the same daily pool and adds a spell substitution. Shadow Walker spends a Fetchling shadow walk use for dimension door, and Triton Portal spends an Undine hydraulic push use on its restricted summon. The builder also repairs 47 corrupted Halfling and Tiefling feat prerequisites and checks selected base or alternate racial traits. Halfling Jinx, Adaptable Luck and Fleet of Foot are available as alternate racial traits. Fleet of Foot applies the correct base speed. Jinx and luck use tracking still require support. Racial Heritage and Planar Heritage grant the chosen eligible race identity for feat and archetype prerequisites. Planar Heritage checks whether Racial Heritage was taken earlier. The choices use the supported humanoid and native outsider ancestries, including orc for existing feat requirements. Physical racial traits, favored class rewards, and race-specific spell or item interactions require further support. Additional alternate racial traits, spell effect resolution for racial spell-like abilities, and elemental affinities also remain future work. Entries with manual requirements remain locked; catalogue presence does not imply automated benefits. See [generated coverage](generated-content-coverage.md#feat-prerequisites) for current counts. The [Core rules](https://legacy.aonprd.com/coreRulebook/feats.html#prerequisites) suspend feat use when a prerequisite is lost; preserving ownership separately from eligibility in draft normalization remains future work. |
| Class option groups | Playable for all supported base classes |
| Prepared and spontaneous spellcasting | Playable for supported spellcasters |
| [Resist Energy](https://legacy.aonprd.com/coreRulebook/spells/resistEnergy.html) | Standard self-casts apply the chosen resistance to typed damage in Actions. Different energies can coexist, as in the [NPC Codex](https://legacy.aonprd.com/npcCodex/core/ranger.html); only the strongest resistance per energy applies. Timers and slot use are saved. Between encounters, deduct whole minutes from Resist Energy alone without advancing the combat round or other effects. Prepared Arcanist casts can spend one Arcane Reservoir point for +1 caster level (+2 with Potent Magic), affecting strength and duration. Casting on another creature does not modify the caster's defenses. Recipients can enter the final strength, energy and time in Actions without spending character resources. This does not automate ally sheets, equipment damage, extracts, the communal spell, or Protection from Energy. |
| Combat statistics | Playable. Current HP tracks damage and healing below zero and is saved as a signed total. [In-combat stabilization](https://legacy.aonprd.com/coreRulebook/combat.html#stable-characters-and-recovery) for an ordinary dying character is resolved on demand in Actions, not on Next round. Healing and recorded aid can stabilize the character, and the sheet saves that state. [Fast healing](https://legacy.aonprd.com/bestiary/universalMonsterRules.html#fast-healing) works below zero but pauses at the ordinary death threshold unless protected by functioning regeneration. Death and resurrection, special abilities, actions while disabled, and recovery over hours still require manual adjudication. |
| [Nonlethal knockout](https://legacy.aonprd.com/coreRulebook/combat.html#nonlethal-damage) | Blocks starting weapon attacks and combat maneuvers, supported spell casts, Consume Spells, Healing Ki, and both forms of Wholeness of Body. Receiving healing and recording an opponent's escape remain available. Other activated abilities, negative-HP consciousness exceptions, and general action accounting still need review. |
| [Nonlethal overflow](https://legacy.aonprd.com/coreRulebook/combat.html#nonlethal-damage) | Incoming precision damage converted by Softstrike Monk’s Resilient Body counts as lethal once nonlethal damage reaches maximum HP, unless regeneration is functioning. Manual nonlethal totals and existing saves are not changed. |
| [Perfect Bastion](https://legacy.aonprd.com/ultimateCombat/classArchetypes/paladin.html#sacred-shield) | A level-20 Sacred Shield can activate personal regeneration 10 in Actions while the Bastion of Good target is active. Incoming damage changes signed HP; mark damage from any other source to suppress regeneration for the following round. Suppression survives saving. The app does not adjudicate death, identify attackers, manage ally sheets, or automatically distinguish damage that cannot be healed by regeneration. |
| Save, load, import, export and print | Playable |
| Equipment and inventory | Playable with persistent currency, carrying capacity, encumbrance, armour, shields, weapons, damage, critical and range statistics |
| Domains | All 33 Core Cleric domains are deity-restricted and support powers, spell lists and domain-slot usage |
| Alignment and channel energy | Cleric restrictions, polarity, dice, DC, daily uses, refresh and persistence are integrated |
| Arcane schools and bond | Core schools, opposition costs, specialist slots, familiar and bonded-item paths are integrated |
| Bloodlines | All ten Core and all ten APG Sorcerer bloodlines and their dependent choices are integrated |
| Oracle mysteries | All ten APG mysteries include granted skills, mystery spells, level-gated revelations and capstones |
| Browser end-to-end tests | Martial, prepared-caster, spontaneous-caster, prerequisite, persistence and equipment journeys run in Chromium CI |
| Multiclassing | Complete: arbitrary distinct class entries combine progression, class-specific archetypes and choices, independent spellbooks and resources, feat prerequisites, level-up previews, and save/load restoration |
| Alternate racial traits | All 50 APG options for the seven Core ancestries are selectable with replacement conflicts, derived-stat recalculation, and persistence |
| Traits | All 40 APG basic traits and both Framed campaign variants are playable with category restrictions. The Framed variants use the revised 2016 Pathfinder RPG rules. |
| Archetypes | 1,195 sourced archetypes are searchable. Compatible archetypes can be stacked, overlapping replacements are blocked, ancestry restrictions are enforced, and stacks persist. Each selector reports full, partial, or descriptive coverage; current totals are generated in `generated-content-coverage.md`. Planar Oracle tracks its associated plane and applies its resistance, immunity, and DR 10/magic to incoming damage. At oracle level 20 it reports native outsider on that plane and extraplanar outsider elsewhere. Conditional archetype save bonuses have dedicated rolls in Actions. Possessed Oracle also uses its current Will modifier and the applicable Two Minds bonus when rerolling a failed save. Separatist retains its domain spell slots, filters the two domains by deity and alignment, and shows the reduced effective values and later unlocks for its off-list domain powers. Animal, Knowledge, and Trickery grant their published class skills, including when a subdomain retains those skills. Bespoke effects that require a dedicated subsystem remain explicitly identified until that subsystem exists. |

## Definition of playable

A class or system is listed as playable only when it is exposed in the web interface, processed by the rules engine, validated by the data pipeline and covered by automated tests.
