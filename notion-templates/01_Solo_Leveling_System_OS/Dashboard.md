# [!] SYSTEM COMMAND CENTER — SOLO LEVELING PLAYER OS

> **PLAYER DIRECTIVE**: *"Every missed rep and wasted hour keeps you at Rank E. Execute today's protocol before 23:59 or enter the Penalty Zone."*

---

## 1. PLAYER STATUS & RANK ENGINE
- **Current Rank**: `E` -> `D` -> `C` -> `B` -> `A` -> `S` -> `SS` -> `SSS`
- **XP Formula (Notion Formula 2.0)**:
  - Daily Quest XP: `if(prop("Done"), prop("XP"), 0)`
  - Hunter Rank Formula: `if(prop("Total XP") >= 10000, "SSS", if(prop("Total XP") >= 6000, "S", if(prop("Total XP") >= 3000, "A", if(prop("Total XP") >= 1500, "B", if(prop("Total XP") >= 700, "C", if(prop("Total XP") >= 250, "D", "E"))))))`

---

## 2. LINKED DATABASES TO EMBED HERE
1. **Daily Quest Ultimatum** (`Daily_Quests.csv` -> Board / Checklist View filtered to `Today`)
2. **Workout & Progressive Overload Log** (`Workout_Overload_Log.csv` -> Table View sorted by `Date` desc)
3. **Dynamic Calorie & Macro Planner** (`Calorie_Macro_Planner.csv` -> Gallery View)
4. **Sovereign Time-Capital Ledger** (`Time_Capital_Ledger.csv` -> Table View)

---

## 3. 7-DAY AWAKENING MILESTONES
- [ ] **Day 1**: Complete 1st Workout + 1st Daily Quest
- [ ] **Day 2**: Lock in 2-Day Streak + Earn Mana Shield
- [ ] **Day 3**: Unlock *Shadow Vanguard* Title
- [ ] **Day 5**: Complete Rank E -> D Strength Benchmark
- [ ] **Day 7**: Clear Weekly Boss + Log 90-Day Weight Checkpoint
