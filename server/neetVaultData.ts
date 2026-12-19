// Comprehensive, NCERT-verified NEET UG dataset (Class 11 & 12 Botany, Zoology, Chemistry & Physics)

export interface NeetTrap {
  id: string;
  subj: string;
  chapter: string;
  trap: string;
  fact: string;
}

export const NEET_TRAPS_FULL: NeetTrap[] = [
  // ==================== BOTANY (Class 11 & 12) ====================
  { id: "b1", subj: "Botany", chapter: "Living World", trap: "Scientific names are italicized in handwritten notes too.", fact: "Printed in italics to indicate Latin origin; when handwritten, genus and specific epithet are SEPARATELY underlined." },
  { id: "b2", subj: "Botany", chapter: "Living World", trap: "As we go higher from species to kingdom, common characters increase.", fact: "Number of common characteristics DECREASES from species to kingdom; highest similarity is at species level." },
  { id: "b3", subj: "Botany", chapter: "Biological Classification", trap: "Viruses contain both DNA and RNA.", fact: "No virus contains both RNA and DNA; a virus has either RNA or DNA as its infectious genetic material." },
  { id: "b4", subj: "Botany", chapter: "Biological Classification", trap: "Viroids have a protective protein capsid around RNA.", fact: "Discovered by T.O. Diener (1971), viroids are free infectious low-molecular-weight RNA and LACK a protein coat." },
  { id: "b5", subj: "Botany", chapter: "Biological Classification", trap: "Prions contain single-stranded circular RNA.", fact: "Prions are abnormally folded INFECTIOUS PROTEINS (similar in size to viruses) with no nucleic acid; cause BSE/CJD." },
  { id: "b6", subj: "Botany", chapter: "Biological Classification", trap: "Mycoplasma have a thin peptidoglycan cell wall.", fact: "Mycoplasma completely lack a cell wall, are the smallest living cells known, and can survive without oxygen." },
  { id: "b7", subj: "Botany", chapter: "Biological Classification", trap: "Diatoms have indestructible cell walls due to chitin.", fact: "Diatom walls are embedded with SILICA forming two thin overlapping shells (like a soap box), forming diatomaceous earth." },
  { id: "b8", subj: "Botany", chapter: "Biological Classification", trap: "Cyanobacteria are eukaryotic photosynthetic algae.", fact: "Cyanobacteria (BGA) are PROKARYOTIC (Kingdom Monera) with chlorophyll a; Nostoc & Anabaena fix N2 in heterocysts." },
  { id: "b9", subj: "Botany", chapter: "Biological Classification", trap: "Dinoflagellates have a rigid cellulosic cell wall with 1 flagellum.", fact: "Dinoflagellates have stiff cellulose plates on the outer surface and TWO flagella (one longitudinal, one transverse in furrow)." },
  { id: "b10", subj: "Botany", chapter: "Biological Classification", trap: "In Ascomycetes, conidia are produced endogenously inside ascus.", fact: "Conidia are produced EXOGENOUSLY on conidiophores, whereas sexual ascospores are produced ENDOGENOUSLY inside asci." },
  { id: "b11", subj: "Botany", chapter: "Biological Classification", trap: "Deuteromycetes show both asexual and sexual reproduction.", fact: "Deuteromycetes (Fungi Imperfecti) have ONLY asexual/vegetative phases known (conidia); once sexual stage is found, they move to Ascomycetes/Basidiomycetes." },
  { id: "b12", subj: "Botany", chapter: "Biological Classification", trap: "In lichens, phycobiont is fungal and mycobiont is algal.", fact: "Phycobiont = algal component (autotrophic, prepares food); Mycobiont = fungal component (absorbs water/minerals, provides shelter)." },
  { id: "b13", subj: "Botany", chapter: "Plant Kingdom", trap: "In bryophytes and pteridophytes, the main plant body is diploid sporophyte.", fact: "In bryophytes dominant phase is haploid gametophyte; in pteridophytes it is diploid sporophyte." },
  { id: "b14", subj: "Botany", chapter: "Plant Kingdom", trap: "Agar is obtained from brown algae like Laminaria.", fact: "Agar is obtained from red algae Gelidium and Gracilaria; brown algae yield algin, red algae yield carrageen." },
  { id: "b15", subj: "Botany", chapter: "Plant Kingdom", trap: "Stored food in Rhodophyceae (red algae) is mannitol and laminarin.", fact: "Phaeophyceae store laminarin/mannitol; Rhodophyceae store FLORIDEAN STARCH (similar to amylopectin & glycogen)." },
  { id: "b16", subj: "Botany", chapter: "Plant Kingdom", trap: "Red algae produce biflagellate zoospores.", fact: "Rhodophyceae have NO flagellated/motile stages at all (non-motile spores & non-motile gametes)." },
  { id: "b17", subj: "Botany", chapter: "Plant Kingdom", trap: "Gymnosperms exhibit double fertilization.", fact: "Double fertilization (syngamy + triple fusion -> 3n PEN) is unique to angiosperms; gymnosperm endosperm is haploid (n) formed before fertilization." },
  { id: "b18", subj: "Botany", chapter: "Plant Kingdom", trap: "In Cycas, pinnate leaves persist for a few days and roots have mycorrhiza.", fact: "Pinus has mycorrhizal roots; Cycas has CORALLOID ROOTS associated with N2-fixing cyanobacteria." },
  { id: "b19", subj: "Botany", chapter: "Plant Kingdom", trap: "Selaginella and Salvinia are homosporous pteridophytes.", fact: "Selaginella and Salvinia are HETEROSPOROUS (produce microspores & megaspores—precursor to seed habit)." },
  { id: "b20", subj: "Botany", chapter: "Morphology", trap: "Sweet potato is a stem modification and potato is a root modification.", fact: "Potato is a modified stem (tuber); sweet potato is a modified adventitious root (analogous structures)." },
  { id: "b21", subj: "Botany", chapter: "Morphology", trap: "Pneumatophores in Rhizophora grow downward for water absorption.", fact: "Pneumatophores grow VERTICALLY UPWARD out of swampy soil to obtain oxygen for respiration." },
  { id: "b22", subj: "Botany", chapter: "Morphology", trap: "Mustard and China rose show opposite phyllotaxy.", fact: "China rose, mustard & sunflower = alternate; Calotropis & guava = opposite; Alstonia = whorled." },
  { id: "b23", subj: "Botany", chapter: "Morphology", trap: "In cymose inflorescence, the main axis grows unlimitedly in acropetal order.", fact: "Racemose = unlimited growth, acropetal; Cymose = main axis terminates in a flower (limited growth), basipetal order." },
  { id: "b24", subj: "Botany", chapter: "Morphology", trap: "Mustard, China rose and Brinjal have epigynous flowers (inferior ovary).", fact: "Mustard, China rose & Brinjal have HYPOGYNOUS flowers (superior ovary); Plum, Rose, Peach = perigynous; Guava, Cucumber, ray florets of sunflower = epigynous." },
  { id: "b25", subj: "Botany", chapter: "Morphology", trap: "Vexillary aestivation is characteristic of Solanaceae.", fact: "Vexillary (papilionaceous: 1 standard, 2 wings, 2 keel) aestivation is found in Fabaceae (pea, bean)." },
  { id: "b26", subj: "Botany", chapter: "Morphology", trap: "Coconut fruit is a berry and mango mesocarp is stony.", fact: "Both mango & coconut are DRUPES; mango has fleshy edible mesocarp, coconut has fibrous mesocarp & stony endocarp." },
  { id: "b27", subj: "Botany", chapter: "Morphology", trap: "Castor and maize seeds are non-albuminous (non-endospermic).", fact: "Pea, bean, gram & orchids are non-albuminous; castor, wheat, maize, barley & coconut are albuminous (endospermic)." },
  { id: "b28", subj: "Botany", chapter: "Anatomy", trap: "Casparian strips in endodermis are made of lignin.", fact: "Endodermal cells have tangential & radial walls coated with water-impermeable waxy SUBERIN as Casparian strips." },
  { id: "b29", subj: "Botany", chapter: "Anatomy", trap: "In dicot stem, vascular bundles are radial and exarch.", fact: "Roots = radial & exarch xylem; dicot stems = conjoint, open vascular bundles in a ring with ENDARCH protoxylem." },
  { id: "b30", subj: "Botany", chapter: "Anatomy", trap: "Bulliform cells are present in dicot leaf lower epidermis.", fact: "Bulliform cells are large, empty, colourless cells on the ADAXIAL (upper) epidermis of grasses (monocot leaves) that curl leaves to minimize water loss." },
  { id: "b31", subj: "Botany", chapter: "Anatomy", trap: "Heartwood conducts water rapidly while sapwood only gives mechanical support.", fact: "Heartwood (duramen) is dead, dark, filled with tannins/resins and does NOT conduct water; SAPWOOD (alburnum) conducts water & minerals." },
  { id: "b32", subj: "Botany", chapter: "Cell: Unit of Life", trap: "Mesosomes are found in eukaryotic mitochondria.", fact: "Mesosomes are specialized infoldings of plasma membrane in PROKARYOTES (cell wall synthesis, DNA replication, respiration)." },
  { id: "b33", subj: "Botany", chapter: "Cell: Unit of Life", trap: "Plasma membrane is symmetrical with carbohydrates facing the cytoplasm.", fact: "Fluid mosaic model: lipids are arranged in a bilayer; glycoproteins/glycolipids face the EXTRACELLULAR side." },
  { id: "b34", subj: "Botany", chapter: "Cell: Unit of Life", trap: "Prokaryotic ribosomes are 80S (50S + 30S).", fact: "Prokaryotic & organellar (mitochondria/chloroplast) ribosomes are 70S (50S + 30S); eukaryotic cytoplasmic ribosomes are 80S (60S + 40S)." },
  { id: "b35", subj: "Botany", chapter: "Cell: Unit of Life", trap: "Lysosomal hydrolytic enzymes work best at alkaline pH.", fact: "Lysosomal hydrolases (lipases, proteases, carbohydrases) are optimally active at ACIDIC pH (~5)." },
  { id: "b36", subj: "Botany", chapter: "Cell: Unit of Life", trap: "Centrioles have a 9+2 arrangement of microtubules.", fact: "Cilia & flagella axoneme = 9+2; Centrioles & basal bodies = 9+0 cartwheel arrangement of triplets." },
  { id: "b37", subj: "Botany", chapter: "Cell Cycle", trap: "DNA replication occurs in G2 phase.", fact: "DNA replication occurs in S (synthesis) phase; DNA content doubles (2C -> 4C) while chromosome number stays 2n." },
  { id: "b38", subj: "Botany", chapter: "Cell Cycle", trap: "Cells in G0 (quiescent) stage are metabolically inactive and dead.", fact: "Cells in G0 remain metabolically ACTIVE but no longer proliferate unless called on to do so." },
  { id: "b39", subj: "Botany", chapter: "Cell Cycle", trap: "Recombination (crossing over) occurs during leptotene.", fact: "Synapsis = Zygotene; Crossing over (recombinase) = PACHYTENE; Chiasmata visible = Diplotene; Terminalisation = Diakinesis." },
  { id: "b40", subj: "Botany", chapter: "Cell Cycle", trap: "Centromere splits during Anaphase I of meiosis.", fact: "Homologous chromosomes separate in Anaphase I while sister chromatids stay joined at centromeres; centromere splits in Anaphase II." },
  { id: "b41", subj: "Botany", chapter: "Photosynthesis", trap: "RuBisCO is present in mesophyll cells of C4 plants.", fact: "In C4 plants, PEPcase is in mesophyll cells (lacks RuBisCO), while RuBisCO is localized in bundle sheath cells." },
  { id: "b42", subj: "Botany", chapter: "Photosynthesis", trap: "Cyclic photophosphorylation produces both ATP and NADPH.", fact: "Cyclic photophosphorylation involves only PSI and results ONLY in synthesis of ATP (no NADPH + H+, no O2)." },
  { id: "b43", subj: "Botany", chapter: "Photosynthesis", trap: "Photorespiration synthesizes ATP without wasting energy.", fact: "Photorespiration (C2 cycle) neither synthesizes sugar nor ATP/NADPH—it releases CO2 using ATP (wasteful process avoided by C4 plants)." },
  { id: "b44", subj: "Botany", chapter: "Photosynthesis", trap: "Primary CO2 acceptor in C3 cycle is 3-PGA and in C4 is OAA.", fact: "Primary CO2 ACCEPTOR in C3 is 5C RuBP (first stable product = 3-PGA); in C4 acceptor is 3C PEP (first stable product = 4C OAA)." },
  { id: "b45", subj: "Botany", chapter: "Photosynthesis", trap: "For every CO2 fixed in Calvin cycle, 2 ATP and 2 NADPH are required.", fact: "Per CO2 fixed: 3 ATP and 2 NADPH are required (for 1 glucose = 6 CO2 -> 18 ATP + 12 NADPH)." },
  { id: "b46", subj: "Botany", chapter: "Respiration", trap: "Succinate dehydrogenase is located in the mitochondrial matrix.", fact: "All Krebs cycle enzymes are in mitochondrial matrix EXCEPT succinate dehydrogenase, which is bound to the inner mitochondrial membrane." },
  { id: "b47", subj: "Botany", chapter: "Respiration", trap: "Glycolysis takes place in mitochondrial matrix and requires O2.", fact: "Glycolysis (EMP pathway) occurs in CYTOPLASM of all living cells and does NOT require O2." },
  { id: "b48", subj: "Botany", chapter: "Respiration", trap: "RQ (Respiratory Quotient) of proteins and fats is greater than 1.", fact: "RQ = 1 for carbohydrates, ~0.7 for fats (tripalmitin), ~0.9 for proteins, and >1 for organic acids." },
  { id: "b49", subj: "Botany", chapter: "Respiration", trap: "Fermentation yields 38 ATP per glucose.", fact: "Both alcoholic and lactic acid fermentation release <7% of glucose energy -> net only 2 ATP." },
  { id: "b50", subj: "Botany", chapter: "Plant Growth", trap: "Cytokinin is a gaseous hormone causing fruit ripening.", fact: "Ethylene is the gaseous PGR responsible for fruit ripening; cytokinin promotes cytokinesis and delays leaf senescence." },
  { id: "b51", subj: "Botany", chapter: "Plant Growth", trap: "ABA promotes seed germination and acts synergistically with gibberellins.", fact: "ABA induces seed dormancy and acts as an ANTAGONIST to GAs (gibberellic acid) for seed germination." },
  { id: "b52", subj: "Botany", chapter: "Plant Growth", trap: "Auxins inhibit rooting in stem cuttings and promote apical bud dormancy.", fact: "Auxins (IAA, IBA, NAA) INITIATE rooting in stem cuttings and promote apical dominance (suppress lateral buds)." },
  { id: "b53", subj: "Botany", chapter: "Sexual Reprod.", trap: "Sporopollenin of pollen intine is degraded by strong acids.", fact: "Sporopollenin forms the EXINE (outer layer) and is the most resistant organic material known—no enzyme degrades it." },
  { id: "b54", subj: "Botany", chapter: "Sexual Reprod.", trap: "Pollination in Vallisneria occurs above water, and in water lily by water.", fact: "Vallisneria is pollinated BY water; water hyacinth and water lily flowers emerge above water and are pollinated by INSECTS or wind." },
  { id: "b55", subj: "Botany", chapter: "Sexual Reprod.", trap: "Typical angiosperm embryo sac at maturity is 8-celled, 7-nucleate.", fact: "Mature angiosperm embryo sac (Polygonum type) is 7-CELLED, 8-NUCLEATE (3 antipodals, 1 central cell with 2 polar nuclei, 2 synergids, 1 egg)." },
  { id: "b56", subj: "Botany", chapter: "Sexual Reprod.", trap: "Filiform apparatus is located in antipodal cells.", fact: "Filiform apparatus is a cellular thickening at the micropylar tip of SYNERGIDS that guides the pollen tube." },
  { id: "b57", subj: "Botany", chapter: "Sexual Reprod.", trap: "Geitonogamy is genetically cross-pollination.", fact: "Geitonogamy (pollen to another flower on the SAME plant) is functionally cross-pollination (needs pollinating agent) but genetically SELF-pollination." },
  { id: "b58", subj: "Botany", chapter: "Inheritance", trap: "Down's syndrome is due to monosomy of X chromosome.", fact: "Down's syndrome = Trisomy of chromosome 21 (47); Turner's = 45, XO (monosomy); Klinefelter's = 47, XXY." },
  { id: "b59", subj: "Botany", chapter: "Inheritance", trap: "In grasshoppers and birds, males are heterogametic (XY).", fact: "Grasshoppers = XX (female) / XO (male); Birds = ZZ (male) / ZW (female heterogametic)." },
  { id: "b60", subj: "Botany", chapter: "Inheritance", trap: "Morgan worked on Pisum sativum and found linkage.", fact: "Mendel = Pisum sativum; T.H. Morgan = Drosophila melanogaster (fruit fly); Alfred Sturtevant = first genetic map." },
  { id: "b61", subj: "Botany", chapter: "Molecular Basis", trap: "All three RNAs in eukaryotes are transcribed by RNA polymerase II.", fact: "RNA Pol I = rRNAs (28S, 18S, 5.8S); Pol II = hnRNA/mRNA; Pol III = tRNA, 5srRNA, snRNAs." },
  { id: "b62", subj: "Botany", chapter: "Molecular Basis", trap: "In lac operon, the i gene is inducible and encodes lactose.", fact: "The 'i' stands for INHIBITOR (constitutive gene) that continuously makes repressor protein; lactose/allolactose is the inducer." },
  { id: "b63", subj: "Botany", chapter: "Molecular Basis", trap: "tRNA has an anticodon loop of 5 bases.", fact: "tRNA has a 3-base anticodon loop complementary to mRNA codon and a 3'-CCA amino acid acceptor end." },
  { id: "b64", subj: "Botany", chapter: "Molecular Basis", trap: "DNA replication in prokaryotes has multiple origins of replication.", fact: "Prokaryotes (E. coli) have a SINGLE ori; eukaryotes have multiple origins." },
  { id: "b65", subj: "Botany", chapter: "Molecular Basis", trap: "Capping adds poly-A tail at 5' end and tailing adds methyl guanosine at 3' end.", fact: "Capping adds methyl guanosine triphosphate at 5'-end; Tailing adds 200–300 adenylate residues at 3'-end." },
  { id: "b66", subj: "Botany", chapter: "Microbes", trap: "Statins come from Trichoderma polysporum.", fact: "Statins (blood-cholesterol lowering) = Monascus purpureus; Cyclosporin A (immunosuppressant) = Trichoderma polysporum; Streptokinase = Streptococcus." },
  { id: "b67", subj: "Botany", chapter: "Microbes", trap: "BOD is high in clean water and low in polluted sewage.", fact: "Higher BOD (Biochemical Oxygen Demand) = greater polluting potential and lower dissolved O2." },
  { id: "b68", subj: "Botany", chapter: "Ecology", trap: "Secondary succession takes longer than primary succession.", fact: "Secondary succession is FASTER because soil/sediment is already present." },
  { id: "b69", subj: "Botany", chapter: "Ecology", trap: "Pyramid of energy can be inverted in a sea ecosystem.", fact: "Pyramid of energy is ALWAYS upright; pyramid of biomass in sea is generally inverted (fishes > phytoplankton biomass)." },
  { id: "b70", subj: "Botany", chapter: "Ecology", trap: "GPP - R = Secondary Productivity.", fact: "GPP - R = NPP (Net Primary Productivity); Secondary productivity is rate of formation of new organic matter by consumers." },
  { id: "b71", subj: "Botany", chapter: "Ecology", trap: "In logistic growth curve (Verhulst-Pearl), rN/K = 1 gives maximum growth.", fact: "Logistic equation: dN/dt = rN((K-N)/K); growth is maximum at N = K/2, zero when N = K." },
  { id: "b72", subj: "Botany", chapter: "Ecology", trap: "In-situ conservation includes zoological parks and seed banks.", fact: "In-situ (on-site) = Biosphere reserves, National parks, Wildlife sanctuaries, Sacred groves; Ex-situ (off-site) = Zoos, Botanical gardens, Cryopreservation, Seed banks." },

  // ==================== ZOOLOGY (Class 11 & 12) ====================
  { id: "z1", subj: "Zoology", chapter: "Animal Kingdom", trap: "All chordates are vertebrates.", fact: "All vertebrates are chordates, but NOT all chordates are vertebrates (Urochordata & Cephalochordata lack vertebral column)." },
  { id: "z2", subj: "Zoology", chapter: "Animal Kingdom", trap: "Ctenophores show metagenesis (alternation of generation).", fact: "Cnidarians (Obelia) show metagenesis (polyp <-> medusa); Ctenophores show bioluminescence & 8 ciliated comb plates." },
  { id: "z3", subj: "Zoology", chapter: "Animal Kingdom", trap: "Malpighian tubules are excretory organs in annelids.", fact: "Annelids = Nephridia; Arthropods (cockroach) = Malpighian tubules; Platyhelminthes = Flame cells; Hemichordata = Proboscis gland." },
  { id: "z4", subj: "Zoology", chapter: "Animal Kingdom", trap: "All reptiles have a 3-chambered heart without exception.", fact: "Reptiles usually have a 3-chambered heart, EXCEPT CROCODILES which have a 4-chambered heart." },
  { id: "z5", subj: "Zoology", chapter: "Animal Kingdom", trap: "Bony fishes (Osteichthyes) lack operculum and swim bladder.", fact: "Chondrichthyes (cartilaginous) lack operculum & air bladder (must swim constantly); Osteichthyes HAVE operculum & air bladder." },
  { id: "z6", subj: "Zoology", chapter: "Animal Kingdom", trap: "All mammals are viviparous.", fact: "Ornithorhynchus (Platypus) is an OVIPAROUS mammal." },
  { id: "z7", subj: "Zoology", chapter: "Structural Org.", trap: "Smooth muscles are striated and voluntary.", fact: "Smooth muscles are NON-striated (fusiform) and involuntary; cardiac muscles are branched, striated and involuntary." },
  { id: "z8", subj: "Zoology", chapter: "Structural Org.", trap: "Tendons connect bone to bone; ligaments connect muscle to bone.", fact: "Tendons = skeletal muscle to bone; Ligaments = bone to bone (both dense regular connective tissue)." },
  { id: "z9", subj: "Zoology", chapter: "Structural Org.", trap: "In cockroach, gizzard helps in storing food and crop grinds food.", fact: "Crop = stores food; Gizzard (proventriculus) has 6 chitinous teeth for GRINDING food." },
  { id: "z10", subj: "Zoology", chapter: "Structural Org.", trap: "Frogs are ureotelic as tadpoles and ammonotelic as adults.", fact: "Tadpoles are ammonotelic (aquatic); adult frogs excrete urea (UREOTELIC)." },
  { id: "z11", subj: "Zoology", chapter: "Biomolecules", trap: "Inulin is a polymer of glucose.", fact: "Inulin is a polymer of FRUCTOSE; starch, glycogen & cellulose are glucose polymers; chitin is N-acetyl glucosamine polymer." },
  { id: "z12", subj: "Zoology", chapter: "Biomolecules", trap: "All enzymes are strictly proteins.", fact: "Almost all enzymes are proteins, EXCEPT RIBOZYMES (nucleic acids/RNA behaving as enzymes)." },
  { id: "z13", subj: "Zoology", chapter: "Biomolecules", trap: "Competitive inhibitor decreases Vmax while Km stays unchanged.", fact: "Competitive inhibitor (malonate on succinate dehydrogenase) INCREASES apparent Km while Vmax remains UNCHANGED." },
  { id: "z14", subj: "Zoology", chapter: "Biomolecules", trap: "Cellulose gives blue color with iodine (I2).", fact: "Starch forms helical secondary structures that hold I2 (blue color); cellulose lacks complex helices so it does NOT hold I2." },
  { id: "z15", subj: "Zoology", chapter: "Biomolecules", trap: "RuBisCO is the most abundant protein in the animal world.", fact: "COLLAGEN is the most abundant protein in the animal world; RuBisCO is the most abundant protein in the WHOLE BIOSPHERE." },
  { id: "z16", subj: "Zoology", chapter: "Breathing", trap: "Partial pressure of O2 in alveoli is 159 mmHg.", fact: "pO2 = 159 mmHg (atmospheric air), 104 mmHg (alveoli), 95 mmHg (oxygenated blood), 40 mmHg (tissues & deoxygenated blood)." },
  { id: "z17", subj: "Zoology", chapter: "Breathing", trap: "Maximum CO2 (~70%) is transported as carbamino-haemoglobin.", fact: "~70% CO2 is transported as BICARBONATE (HCO3-), ~20–25% as carbamino-haemoglobin, ~7% dissolved in plasma." },
  { id: "z18", subj: "Zoology", chapter: "Breathing", trap: "High H+ concentration shifts oxyhaemoglobin curve to the left.", fact: "High pCO2, high H+ (low pH), high temp, low pO2 (tissue conditions) shift the curve to the RIGHT (favors O2 dissociation)." },
  { id: "z19", subj: "Zoology", chapter: "Breathing", trap: "Pneumotaxic center is located in medulla oblongata.", fact: "Respiratory rhythm center = Medulla; Pneumotaxic center (moderates rhythm) = PONS." },
  { id: "z20", subj: "Zoology", chapter: "Body Fluids", trap: "SAN is present in the lower left corner of left atrium.", fact: "SA Node = right upper corner of RIGHT atrium; AV Node = lower left corner of RIGHT atrium." },
  { id: "z21", subj: "Zoology", chapter: "Body Fluids", trap: "First heart sound 'lub' is due to closure of semilunar valves.", fact: "'Lub' (S1) = closure of tricuspid & bicuspid (AV) valves; 'Dub' (S2) = closure of semilunar valves." },
  { id: "z22", subj: "Zoology", chapter: "Body Fluids", trap: "Heparin, histamine and serotonin are secreted by eosinophils.", fact: "BASOPHILS secrete histamine, serotonin & heparin; Eosinophils resist infections & associate with allergies." },
  { id: "z23", subj: "Zoology", chapter: "Body Fluids", trap: "In ECG, P-wave represents ventricular depolarization.", fact: "P-wave = Atrial depolarization; QRS complex = Ventricular depolarization; T-wave = Ventricular repolarization." },
  { id: "z24", subj: "Zoology", chapter: "Excretory", trap: "PCT is impermeable to water.", fact: "PCT reabsorbs ~70-80% of electrolytes & water; descending limb of Henle's loop is permeable to water, ascending limb is IMPERMEABLE to water." },
  { id: "z25", subj: "Zoology", chapter: "Excretory", trap: "ANF increases blood pressure by constricting blood vessels.", fact: "Atrial Natriuretic Factor (ANF) causes VASODILATION and DECREASES blood pressure (check on RAAS)." },
  { id: "z26", subj: "Zoology", chapter: "Excretory", trap: "Renin is secreted by liver and angiotensinogen by JG cells.", fact: "ANGIOSTENSINOGEN is produced by LIVER; RENIN is released by JG cells of kidney on fall in GFR/BP." },
  { id: "z27", subj: "Zoology", chapter: "Locomotion", trap: "During muscle contraction, A-band shortens.", fact: "I-band and H-zone shorten while A-BAND retains its constant length during sarcomere contraction." },
  { id: "z28", subj: "Zoology", chapter: "Locomotion", trap: "Total ribs are 12 pairs, all attached directly to sternum.", fact: "Pairs 1–7 = True ribs; 8, 9, 10 = False ribs (join 7th rib); 11, 12 = Floating ribs (not connected ventrally)." },
  { id: "z29", subj: "Zoology", chapter: "Locomotion", trap: "White muscle fibres have high myoglobin and many mitochondria.", fact: "Red fibres = high myoglobin, many mitochondria, aerobic; White fibres = low myoglobin, few mitochondria, high sarcoplasmic reticulum (anaerobic)." },
  { id: "z30", subj: "Zoology", chapter: "Neural Control", trap: "Sympathetic system constricts pupils and stimulates salivation.", fact: "Parasympathetic = stimulates salivation & constricts pupils; Sympathetic = dilates pupils, increases heart rate, inhibits digestion." },
  { id: "z31", subj: "Zoology", chapter: "Neural Control", trap: "Rods give daylight (photopic) and color vision.", fact: "CONES = daylight/photopic & color vision; RODS = twilight/scotopic vision (rhodopsin)." },
  { id: "z32", subj: "Zoology", chapter: "Neural Control", trap: "Organ of Corti is located on the Reissner's membrane.", fact: "Organ of Corti (hair cells for hearing) is located on the BASILAR MEMBRANE of cochlea." },
  { id: "z33", subj: "Zoology", chapter: "Endocrine", trap: "Oxytocin and vasopressin are synthesized by the posterior pituitary.", fact: "Oxytocin & ADH are SYNTHESIZED by hypothalamus and transported axonally to posterior pituitary for storage/release." },
  { id: "z34", subj: "Zoology", chapter: "Endocrine", trap: "Parathyroid hormone (PTH) lowers blood Ca2+ levels.", fact: "PTH is HYPERCALCEMIC (raises blood Ca2+); Thyrocalcitonin (TCT) lowers blood Ca2+." },
  { id: "z35", subj: "Zoology", chapter: "Endocrine", trap: "Cortisol, aldosterone and estrogen act via membrane-bound receptors.", fact: "Steroid hormones (cortisol, testosterone, estrogen, progesterone) & iodothyronines enter cell and bind INTRACELLULAR/nuclear receptors; peptide/catecholamines bind membrane receptors." },
  { id: "z36", subj: "Zoology", chapter: "Human Reprod.", trap: "LH surge occurs due to high progesterone before ovulation.", fact: "Rapid LH secretion (~Day 14) ruptures Graafian follicle; progesterone rises sharply AFTER ovulation from corpus luteum." },
  { id: "z37", subj: "Zoology", chapter: "Human Reprod.", trap: "First polar body and secondary oocyte are diploid (2n).", fact: "Secondary oocyte & first polar body are both HAPLOID (n) formed by Meiosis I of primary oocyte (2n)." },
  { id: "z38", subj: "Zoology", chapter: "Human Reprod.", trap: "Acrosome of sperm contains mitochondria for energy.", fact: "Middle piece contains spirally coiled mitochondria; Acrosome (head) contains hydrolytic enzymes (hyaluronidase) for ovum penetration." },
  { id: "z39", subj: "Zoology", chapter: "Reprod. Health", trap: "Copper-releasing IUDs suppress ovulation.", fact: "Cu ions suppress SPERM MOTILITY & fertilizing capacity; hormone-releasing IUDs (LNG-20, Progestasert) make uterus unsuitable for implantation & cervix hostile." },
  { id: "z40", subj: "Zoology", chapter: "Reprod. Health", trap: "In ZIFT, embryo with >8 blastomeres is transferred into fallopian tube.", fact: "Zygote or up to 8 blastomeres -> ZIFT (into fallopian tube); >8 blastomeres -> IUT (into UTERUS)." },
  { id: "z41", subj: "Zoology", chapter: "Evolution", trap: "Thorn of Bougainvillea and tendril of Cucurbita are analogous.", fact: "Both arise from axillary buds -> HOMOLOGOUS (divergent evolution). Sweet potato & potato = analogous (convergent)." },
  { id: "z42", subj: "Zoology", chapter: "Evolution", trap: "Hardy-Weinberg equilibrium is maintained by genetic drift.", fact: "5 factors DISTURB Hardy-Weinberg equilibrium: Gene flow, Genetic drift, Mutation, Genetic recombination, Natural selection." },
  { id: "z43", subj: "Zoology", chapter: "Evolution", trap: "Hugo de Vries proposed evolution is small, directional variations.", fact: "Darwin = small, directional, gradual; Hugo de Vries = large, random, directionless MUTATIONS (Saltation = single-step large mutation)." },
  { id: "z44", subj: "Zoology", chapter: "Human Health", trap: "IgE crosses the placenta to protect the fetus.", fact: "IgG crosses placenta; IgA is abundant in colostrum; IgE mediates allergic reactions." },
  { id: "z45", subj: "Zoology", chapter: "Human Health", trap: "Active immunity is fast and provides instant relief in snakebite.", fact: "Snakebite antivenom & tetanus antitoxin provide PASSIVE immunity (preformed antibodies) for immediate protection." },
  { id: "z46", subj: "Zoology", chapter: "Human Health", trap: "Widal test confirms Malaria and ELISA confirms Typhoid.", fact: "Widal = Typhoid (Salmonella typhi); ELISA = AIDS (HIV); Biopsy = Cancer." },
  { id: "z47", subj: "Zoology", chapter: "Human Health", trap: "Sporozoites of Plasmodium infect human RBCs directly first.", fact: "Sporozoites first infect LIVER cells (asexual multiplication), then release merozoites that attack RBCs (causing haemozoin release & chills)." },
  { id: "z48", subj: "Zoology", chapter: "Biotech", trap: "EcoRI cuts between A and T leaving blunt ends.", fact: "EcoRI recognizes 5'-GAATTC-3' and cuts between G and A on both strands -> STICKY ends." },
  { id: "z49", subj: "Zoology", chapter: "Biotech", trap: "In gel electrophoresis, DNA fragments move toward cathode.", fact: "DNA is negatively charged and moves toward the ANODE (+), with smaller fragments moving farther." },
  { id: "z50", subj: "Zoology", chapter: "Biotech", trap: "Taq polymerase is isolated from E. coli.", fact: "Thermostable Taq polymerase comes from Thermus aquaticus (survives 94°C PCR denaturation)." },
  { id: "z51", subj: "Zoology", chapter: "Biotech", trap: "RNAi uses dsDNA to silence nematode genes.", fact: "RNAi (RNA interference) uses complementary dsRNA to silence specific mRNA of Meloidogyne incognita in tobacco roots." },
  { id: "z52", subj: "Zoology", chapter: "Biotech", trap: "Maturing insulin contains A, B, and C peptide chains.", fact: "Pro-insulin has A, B & C-peptide; mature functional insulin has ONLY A and B chains linked by disulfide bridges (C-peptide is removed)." },

  // ==================== CHEMISTRY (Inorganic, Organic, Physical) ====================
  { id: "c1", subj: "Inorganic Chem", chapter: "Chemical Bonding", trap: "O2 molecule has no unpaired electrons and is diamagnetic.", fact: "MO theory shows O2 has 2 unpaired e- in pi*2p -> PARAMAGNETIC (B2 is also paramagnetic; C2 and N2 are diamagnetic)." },
  { id: "c2", subj: "Inorganic Chem", chapter: "Chemical Bonding", trap: "BF3 has dipole moment greater than NF3.", fact: "BF3 is trigonal planar -> dipole moment = 0; NH3 > NF3 because lone pair & N-H dipoles reinforce in NH3." },
  { id: "c3", subj: "Inorganic Chem", chapter: "Periodicity", trap: "Electron gain enthalpy of Fluorine is more negative than Chlorine.", fact: "CHLORINE has more negative electron gain enthalpy than Fluorine due to inter-electronic repulsion in compact 2p orbitals of F." },
  { id: "c4", subj: "Inorganic Chem", chapter: "p-Block", trap: "NH3 has higher boiling point than H2O and HF.", fact: "Boiling point order: H2O > HF > NH3; H2O forms 4 H-bonds per molecule in network." },
  { id: "c5", subj: "Inorganic Chem", chapter: "p-Block", trap: "Acidic strength of halogen acids follows HF > HCl > HBr > HI.", fact: "In aqueous solution: HI > HBr > HCl > HF because H-X bond dissociation enthalpy drops sharply down the group." },
  { id: "c6", subj: "Inorganic Chem", chapter: "p-Block", trap: "H3PO3 is tribasic and H3PO4 is dibasic.", fact: "H3PO4 = tribasic (3 P-OH); H3PO3 = DIBASIC (2 P-OH, 1 P-H); H3PO2 = MONOBASIC (1 P-OH, 2 P-H, strong reducing agent)." },
  { id: "c7", subj: "Inorganic Chem", chapter: "d & f Block", trap: "Cu2+ is less stable than Cu+ in aqueous solution.", fact: "Cu2+ is MORE stable in aqueous solution because its high hydration enthalpy compensates for 2nd ionization enthalpy; Cu+ disproportionates." },
  { id: "c8", subj: "Inorganic Chem", chapter: "d & f Block", trap: "Lanthanoid contraction is due to strong shielding by 4f electrons.", fact: "Lanthanoid contraction is due to POOR shielding by 4f electrons -> 4d & 5d pairs (Zr/Hf, Nb/Ta) have nearly identical radii." },
  { id: "c9", subj: "Inorganic Chem", chapter: "Coordination", trap: "[Ni(CN)4]2- is tetrahedral and paramagnetic.", fact: "CN- is strong field ligand -> dsp2, square planar, DIAMAGNETIC; [NiCl4]2- is sp3, tetrahedral, paramagnetic (2 unpaired e-)." },
  { id: "c10", subj: "Inorganic Chem", chapter: "Coordination", trap: "Ambidentate ligands cause ionization isomerism.", fact: "Ambidentate ligands (NO2-, SCN-, CN-) cause LINKAGE isomerism." },
  { id: "c11", subj: "Organic Chem", chapter: "GOC", trap: "Carbocation stability: primary > secondary > tertiary.", fact: "Carbocation & free radical stability: 3° > 2° > 1° > CH3+ (hyperconjugation + +I); carbanion stability is opposite (CH3- > 1° > 2° > 3°)." },
  { id: "c12", subj: "Organic Chem", chapter: "Hydrocarbons", trap: "Peroxide effect works with HCl, HBr, and HI.", fact: "Kharasch / peroxide effect (anti-Markovnikov) works ONLY with HBr." },
  { id: "c13", subj: "Organic Chem", chapter: "Haloalkanes", trap: "SN1 reaction proceeds with 100% inversion of configuration.", fact: "SN2 = 1-step, 100% inversion (1° > 2° > 3°); SN1 = 2-step via planar carbocation -> RACEMIZATION (3° > 2° > 1°)." },
  { id: "c14", subj: "Organic Chem", chapter: "Alcohols/Phenols", trap: "Phenol reacts with NaHCO3 to liberate CO2.", fact: "Carboxylic acids liberate CO2 with NaHCO3; phenol is too weak an acid (unless strongly -NO2 substituted like picric acid)." },
  { id: "c15", subj: "Organic Chem", chapter: "Alcohols/Phenols", trap: "o-Nitrophenol is less volatile than p-nitrophenol.", fact: "o-Nitrophenol has INTRAMOLECULAR H-bonding -> steam volatile; p-nitrophenol has INTERMOLECULAR H-bonding -> higher BP." },
  { id: "c16", subj: "Organic Chem", chapter: "Aldehydes/Ketones", trap: "Benzaldehyde gives positive Fehling's test.", fact: "Aromatic aldehydes (benzaldehyde) give Tollens' test (silver mirror) but do NOT reduce Fehling's solution." },
  { id: "c17", subj: "Organic Chem", chapter: "Amines", trap: "In aqueous phase, basicity of methylamines is 3° > 2° > 1°.", fact: "In aqueous solution: (CH3)2NH > CH3NH2 > (CH3)3N > NH3 (2° > 1° > 3°); for ethylamines 2° > 3° > 1°; gas phase always 3° > 2° > 1°." },
  { id: "c18", subj: "Organic Chem", chapter: "Amines", trap: "Aniline undergoes Friedel-Crafts alkylation easily.", fact: "Aniline does NOT undergo Friedel-Crafts because -NH2 forms a salt with Lewis acid AlCl3, strongly deactivating the ring." },
  { id: "c19", subj: "Organic Chem", chapter: "Biomolecules", trap: "Sucrose is a reducing sugar because it contains glucose and fructose.", fact: "Sucrose is NON-REDUCING (glycosidic bond links C1 of alpha-D-glucose and C2 of beta-D-fructose)." },
  { id: "c20", subj: "Organic Chem", chapter: "Biomolecules", trap: "Zwitter ion of amino acid migrates toward cathode at isoelectric point.", fact: "At isoelectric point (pI), net charge on zwitter ion is ZERO, so it does NOT migrate to either electrode." },
  { id: "c21", subj: "Physical Chem", chapter: "Solutions", trap: "Positive deviation from Raoult's law forms maximum boiling azeotrope.", fact: "Positive deviation (ethanol + water) -> higher vapor pressure -> MINIMUM boiling azeotrope; Negative deviation (HNO3 + water) -> MAXIMUM boiling azeotrope." },
  { id: "c22", subj: "Physical Chem", chapter: "Electrochemistry", trap: "On dilution, both conductivity (kappa) and molar conductivity increase.", fact: "Conductivity (kappa) ALWAYS DECREASES on dilution (fewer ions/unit vol), while molar conductivity (Lambda_m) increases." },
  { id: "c23", subj: "Physical Chem", chapter: "Kinetics", trap: "Order of a reaction can never be zero or fractional.", fact: "Molecularity is always a positive integer (1, 2, 3); ORDER is experimental and can be 0, fractional, or integer." },
  { id: "c24", subj: "Physical Chem", chapter: "Thermodynamics", trap: "Work done in free expansion of an ideal gas is non-zero.", fact: "For free expansion (P_ext = 0), W = 0; for isothermal free expansion of ideal gas, delta U = 0 and q = 0." },
  { id: "c25", subj: "Physical Chem", chapter: "Equilibrium", trap: "Adding inert gas at constant volume shifts equilibrium.", fact: "At CONSTANT VOLUME inert gas does NOT shift equilibrium; at constant pressure it shifts toward MORE moles of gas." },

  // ==================== PHYSICS (Class 11 & 12) ====================
  { id: "p1", subj: "Physics", chapter: "Kinematics", trap: "If velocity is zero at an instant, acceleration must also be zero.", fact: "At highest point of vertical throw, velocity = 0 while acceleration = g (9.8 m/s^2 downward) is NON-ZERO." },
  { id: "p2", subj: "Physics", chapter: "Rotational Motion", trap: "Moment of inertia depends only on total mass and shape, not axis.", fact: "Moment of inertia depends critically on the AXIS of rotation and mass distribution (I = sum m r^2)." },
  { id: "p3", subj: "Physics", chapter: "Gravitation", trap: "Escape velocity depends on mass and angle of projection.", fact: "v_e = sqrt(2gR) = 11.2 km/s is INDEPENDENT of projectile mass and launch angle." },
  { id: "p4", subj: "Physics", chapter: "Properties of Matter", trap: "Terminal velocity of a falling sphere is inversely proportional to r^2.", fact: "v_t is DIRECTLY proportional to r^2 (Stokes' law: v_t = 2 r^2 (rho - sigma) g / (9 eta))." },
  { id: "p5", subj: "Physics", chapter: "Thermodynamics", trap: "Isothermal process has delta U = 0 for all real gases.", fact: "delta U = 0 in isothermal process strictly for an IDEAL gas (where U depends only on T)." },
  { id: "p6", subj: "Physics", chapter: "Electrostatics", trap: "Electric field inside a uniformly charged spherical shell is non-zero.", fact: "Electric field inside a uniformly charged shell is ZERO everywhere; potential inside is constant (= kQ/R)." },
  { id: "p7", subj: "Physics", chapter: "Current Electricity", trap: "When a wire is stretched to 2x length, its resistance becomes 2R.", fact: "Volume stays constant (A -> A/n), so stretching n times makes R' = n^2 R (2x stretch -> 4R)." },
  { id: "p8", subj: "Physics", chapter: "Magnetism", trap: "Magnetic force does positive work on a moving charge in circular orbit.", fact: "Magnetic Lorentz force F = q(v x B) is perpendicular to v, so work done by magnetic force is ALWAYS ZERO." },
  { id: "p9", subj: "Physics", chapter: "AC Circuits", trap: "At resonance in series LCR, impedance is maximum.", fact: "At resonance (X_L = X_C), impedance Z = R is MINIMUM, current is MAXIMUM, and power factor cos(phi) = 1." },
  { id: "p10", subj: "Physics", chapter: "Optics", trap: "Convex lens immersed in denser medium (mu_liq > mu_lens) stays converging.", fact: "When mu_medium > mu_lens, focal length changes sign -> convex lens behaves as DIVERGING (concave) lens." },
  { id: "p11", subj: "Physics", chapter: "Modern Physics", trap: "Stopping potential depends on intensity of incident light.", fact: "Stopping potential depends ONLY on frequency/wavelength (above threshold) & work function; photocurrent depends on intensity." },
  { id: "p12", subj: "Physics", chapter: "Modern Physics", trap: "De Broglie wavelength of an electron is proportional to accelerating voltage V.", fact: "lambda = h / sqrt(2 m e V) = 12.27 / sqrt(V) Angstrom (inversely proportional to sqrt(V))." },
  { id: "p13", subj: "Physics", chapter: "Semiconductors", trap: "In unbiased p-n junction, current flows due to drift only.", fact: "At equilibrium, diffusion current = drift current in opposite directions (net = 0); reverse saturation current is due to minority carrier drift." },
  { id: "p14", subj: "Physics", chapter: "Semiconductors", trap: "In Zener diode voltage regulator, Zener is connected in forward bias.", fact: "Zener diode operates in REVERSE breakdown region to maintain constant voltage across load." },
];

export interface HormoneEnzymeRow {
  cat: string;
  name: string;
  source: string;
  action: string;
}

export const NEET_HORMONES_ENZYMES_FULL: HormoneEnzymeRow[] = [
  // Endocrine System
  { cat: "Hypothalamus", name: "GnRH", source: "Hypothalamus", action: "Stimulates anterior pituitary to release LH & FSH" },
  { cat: "Hypothalamus", name: "Somatostatin", source: "Hypothalamus", action: "Inhibits release of Growth Hormone (GH) from anterior pituitary" },
  { cat: "Neurohypophysis", name: "ADH / Vasopressin", source: "Synthesized in Hypothalamus -> Posterior Pituitary", action: "Water & electrolyte reabsorption in DCT/CD; deficiency -> Diabetes Insipidus" },
  { cat: "Neurohypophysis", name: "Oxytocin", source: "Synthesized in Hypothalamus -> Posterior Pituitary", action: "Vigorous uterine smooth muscle contraction at childbirth & milk ejection" },
  { cat: "Adenohypophysis", name: "Prolactin (PRL)", source: "Anterior Pituitary", action: "Regulates growth of mammary glands and formation (synthesis) of milk" },
  { cat: "Adenohypophysis", name: "LH & FSH", source: "Anterior Pituitary", action: "Males: LH acts on Leydig cells (androgens), FSH on Sertoli (spermiogenesis); Females: LH triggers ovulation & corpus luteum" },
  { cat: "Pineal", name: "Melatonin", source: "Pineal gland", action: "Regulates 24-hour diurnal/sleep-wake rhythm, body temp, metabolism & pigmentation" },
  { cat: "Thyroid", name: "T3 & T4 (Thyroxine)", source: "Thyroid follicular cells", action: "Regulates BMR, RBC formation, water/electrolyte balance; deficiency -> Cretinism / Goitre" },
  { cat: "Thyroid", name: "Thyrocalcitonin (TCT)", source: "Parafollicular cells of Thyroid", action: "Protein hormone; LOWERS blood Ca2+ (hypocalcemic)" },
  { cat: "Parathyroid", name: "PTH (Parathormone)", source: "Parathyroid glands (4)", action: "Peptide hormone; RAISES blood Ca2+ via bone resorption, renal reabsorption & gut absorption" },
  { cat: "Thymus", name: "Thymosins", source: "Thymus (degenerates with age)", action: "Differentiation of T-lymphocytes (cell-mediated immunity) + promotes antibody production" },
  { cat: "Adrenal Medulla", name: "Adrenaline & Noradrenaline", source: "Adrenal medulla (Catecholamines)", action: "Emergency fight-or-flight: alertness, pupil dilation, piloerection, sweating, heart rate, glycogenolysis" },
  { cat: "Adrenal Cortex", name: "Aldosterone (Mineralocorticoid)", source: "Zona glomerulosa", action: "Na+ & water reabsorption + K+/phosphate excretion in renal tubules; maintains BP & ECF" },
  { cat: "Adrenal Cortex", name: "Cortisol (Glucocorticoid)", source: "Zona fasciculata", action: "Gluconeogenesis, lipolysis, proteolysis, anti-inflammatory, suppresses immune response, stimulates RBC" },
  { cat: "Pancreas", name: "Insulin", source: "Beta-cells of Islets of Langerhans", action: "Peptide hypoglycemic hormone: enhances cellular glucose uptake & glycogenesis; deficiency -> Diabetes Mellitus" },
  { cat: "Pancreas", name: "Glucagon", source: "Alpha-cells of Islets of Langerhans", action: "Peptide hyperglycemic hormone: stimulates glycogenolysis & gluconeogenesis in hepatocytes" },
  { cat: "Heart / Kidney", name: "ANF (Atrial Natriuretic Factor)", source: "Atrial wall of Heart", action: "Vasodilation -> LOWERS blood pressure (antagonist to RAAS)" },
  { cat: "Kidney", name: "Erythropoietin", source: "Juxtaglomerular (JG) cells", action: "Stimulates erythropoiesis (formation of RBCs in bone marrow)" },
  { cat: "GI Tract", name: "Gastrin", source: "Gastric mucosa", action: "Stimulates gastric glands to secrete HCl and pepsinogen" },
  { cat: "GI Tract", name: "Secretin", source: "Duodenal mucosa", action: "Acts on exocrine pancreas -> secretion of water & bicarbonate (HCO3-) ions" },
  { cat: "GI Tract", name: "Cholecystokinin (CCK)", source: "Duodenal mucosa", action: "Acts on pancreas & gall bladder -> secretion of pancreatic enzymes & bile juice" },
  { cat: "GI Tract", name: "GIP (Gastric Inhibitory Peptide)", source: "GI tract", action: "Inhibits gastric secretion and motility" },

  // Digestive & Cellular Enzymes
  { cat: "Digestion", name: "Salivary Amylase (Ptyalin)", source: "Salivary glands (pH 6.8)", action: "Hydrolyzes ~30% starch into maltose (requires Cl- ion)" },
  { cat: "Digestion", name: "Pepsinogen -> Pepsin", source: "Peptic/Chief cells (pH 1.8 via HCl)", action: "Converts proteins -> proteoses + peptones (active at acidic pH)" },
  { cat: "Digestion", name: "Rennin", source: "Gastric juice of infants", action: "Proteolytic enzyme that digests milk proteins" },
  { cat: "Digestion", name: "Enterokinase", source: "Intestinal mucosa (Succus entericus)", action: "Activates inactive Trypsinogen -> active Trypsin (which activates chymotrypsinogen & procarboxypeptidase)" },
  { cat: "Digestion", name: "Succus Entericus Disaccharidases", source: "Brush border of small intestine (pH 7.8)", action: "Maltase, Lactase, Sucrase, Dipeptidases, Nucleosidases finish final digestion into absorbable monomers" },

  // Molecular Biology & Biotech Enzymes
  { cat: "Replication", name: "DNA Polymerase III / DNA Pol", source: "Prokaryotes / Eukaryotes", action: "Polymerizes ONLY in 5' -> 3' direction (leading strand continuous; lagging strand Okazaki fragments)" },
  { cat: "Replication", name: "DNA Ligase", source: "Molecular glue", action: "Joins Okazaki fragments and seals nicks in sugar-phosphate backbone (phosphodiester bond)" },
  { cat: "Transcription", name: "RNA Polymerase I / II / III", source: "Eukaryotic nucleus", action: "Pol I: rRNAs (28S, 18S, 5.8S); Pol II: hnRNA/mRNA; Pol III: tRNA, 5srRNA, snRNAs" },
  { cat: "Biotech", name: "Restriction Endonuclease (EcoRI)", source: "E. coli RY13", action: "Cuts palindromic 5'-GAATTC-3' between G and A -> sticky ends" },
  { cat: "Biotech", name: "Taq Polymerase", source: "Thermus aquaticus", action: "Thermostable DNA polymerase active at high temp (72°C extension) during PCR" },
  { cat: "Biotech", name: "Lysozyme / Cellulase / Chitinase", source: "DNA Isolation Enzymes", action: "Breaks bacterial (lysozyme), plant (cellulase), and fungal (chitinase) cell walls to release DNA" },
  { cat: "Biotech", name: "Adenosine Deaminase (ADA)", source: "Immune system (Gene therapy 1990)", action: "Crucial for immune function; 1st clinical gene therapy given to 4-yr-old girl via retroviral vector" },
];

export interface AssertionDrill {
  id: string;
  subj: string;
  assertion: string;
  reason: string;
  answer: string;
  why: string;
}

export const NEET_AR_DRILLS: AssertionDrill[] = [
  {
    id: "ar1", subj: "Zoology",
    assertion: "All vertebrates are chordates, but all chordates are not vertebrates.",
    reason: "In protochordates (Urochordata & Cephalochordata), the notochord is not replaced by a bony or cartilaginous vertebral column.",
    answer: "Both A and R are true, and R is the correct explanation of A.",
    why: "Protochordates have notochord (so they are chordates) but lack vertebral column (so not vertebrates)."
  },
  {
    id: "ar2", subj: "Botany",
    assertion: "In C4 plants, photorespiration does not occur.",
    reason: "C4 plants have a mechanism that increases the concentration of CO2 at the enzyme site (RuBisCO in bundle sheath cells).",
    answer: "Both A and R are true, and R is the correct explanation of A.",
    why: "High CO2 around RuBisCO minimizes oxygenase activity, eliminating photorespiration."
  },
  {
    id: "ar3", subj: "Zoology",
    assertion: "Oxytocin and ADH are synthesized by the posterior pituitary.",
    reason: "Posterior pituitary stores and releases oxytocin and vasopressin.",
    answer: "A is FALSE, R is TRUE.",
    why: "Classic NCERT site trap: Oxytocin & ADH are synthesized in the HYPOTHALAMUS, not posterior pituitary."
  },
  {
    id: "ar4", subj: "Chem",
    assertion: "Conductivity (kappa) always decreases with decrease in concentration (dilution).",
    reason: "The number of ions per unit volume that carry the current in a solution decreases on dilution.",
    answer: "Both A and R are true, and R is the correct explanation of A.",
    why: "Kappa = conductance of 1 unit volume -> fewer ions per unit volume = lower kappa (whereas Lambda_m increases)."
  },
  {
    id: "ar5", subj: "Chem",
    assertion: "Aniline does not undergo Friedel-Crafts alkylation.",
    reason: "Aniline forms a salt with Lewis acid AlCl3, giving the nitrogen atom a positive charge which acts as a strong deactivating group.",
    answer: "Both A and R are true, and R is the correct explanation of A.",
    why: "The -NH2+AlCl3- complex is strongly electron-withdrawing and meta-directing."
  },
  {
    id: "ar6", subj: "Botany",
    assertion: "Pyramid of energy is always upright and can never be inverted.",
    reason: "When energy flows from a particular trophic level to the next, some energy is always lost as heat at each step.",
    answer: "Both A and R are true, and R is the correct explanation of A.",
    why: "10% law + thermodynamic heat loss guarantees lower energy at higher trophic levels."
  },
  {
    id: "ar7", subj: "Physics",
    assertion: "Stopping potential in photoelectric effect increases with increase in light intensity.",
    reason: "Greater intensity means more photons incident per second, increasing photocurrent.",
    answer: "A is FALSE, R is TRUE.",
    why: "Stopping potential depends ONLY on frequency/wavelength and work function, NOT intensity."
  },
  {
    id: "ar8", subj: "Zoology",
    assertion: "During muscle contraction, the length of the A-band decreases.",
    reason: "Thin actin filaments slide over thick myosin filaments during contraction.",
    answer: "A is FALSE, R is TRUE.",
    why: "Sliding filament theory is true, which shrinks the I-band and H-zone while the A-band stays CONSTANT."
  },
];

export const NEET_FORMULA_REAGENTS_FULL: { cat: string; name: string; detail: string }[] = [
  { cat: "Physics · Mechanics", name: "Rotational KE & Rolling Acceleration", detail: "a = g sin(theta) / (1 + I/mR^2) | Ring: I = mR^2 | Solid Sphere: 2/5 mR^2 | Hollow Sphere: 2/3 mR^2 | Disc/Solid Cyl: 1/2 mR^2" },
  { cat: "Physics · Gravitation", name: "g Variation & Escape/Orbital Velocity", detail: "g_h = g(1 - 2h/R) | g_d = g(1 - d/R) | v_e = sqrt(2) v_o = 11.2 km/s | T^2 proportional to r^3" },
  { cat: "Physics · Thermo", name: "Carnot Efficiency & Mayer's Relation", detail: "eta = 1 - T2/T1 = W/Q1 | Cp - Cv = R | Work (Isothermal) = 2.303 nRT log(V2/V1) | Adiabatic W = nR(T1-T2)/(gamma-1)" },
  { cat: "Physics · Waves/SHM", name: "Spring/Pendulum Time Period & Doppler", detail: "T = 2*pi*sqrt(m/k) = 2*pi*sqrt(L/g) | Organ pipe: Open f = nv/2L (all harmonics), Closed f = (2n-1)v/4L (odd only)" },
  { cat: "Physics · Electricity", name: "Drift Velocity, Stretching & Wheatstone", detail: "I = n e A v_d | Stretching wire n times -> R' = n^2 R | Power P = V^2/R = I^2 R" },
  { cat: "Physics · Magnetism", name: "Biot-Savart, Cyclotron & Moving Coil Galv.", detail: "B(ring center) = mu0 I / 2R | r = mv / qB | T = 2*pi*m / qB (independent of v) | Shunt S = I_g G / (I - I_g)" },
  { cat: "Physics · AC", name: "Series LCR Impedance & Resonance", detail: "Z = sqrt(R^2 + (XL - XC)^2) | f_0 = 1 / (2*pi*sqrt(LC)) | Power P = V_rms I_rms cos(phi), cos(phi) = R/Z" },
  { cat: "Physics · Optics", name: "Lens Maker, Prism & YDSE", detail: "1/f = (mu-1)(1/R1 - 1/R2) | YDSE beta = lambda D/d | Resolving power & Brewster tan(i_p) = mu" },
  { cat: "Physics · Modern", name: "Photoelectric, Bohr & De Broglie", detail: "K_max = h*nu - phi0 = eV0 | lambda = 12.27/sqrt(V) A | r_n = 0.529 n^2/Z A | E_n = -13.6 Z^2/n^2 eV | N = N0 (1/2)^n" },
  { cat: "Organic · Reducing", name: "LiAlH4 vs NaBH4 vs DIBAL-H", detail: "LiAlH4 reduces acids, esters, ketones, aldehydes, amides, cyanides. NaBH4 reduces ONLY aldehydes, ketones & acyl chlorides. DIBAL-H turns esters/nitriles -> aldehydes." },
  { cat: "Organic · Oxidizing", name: "PCC vs KMnO4 / Jones vs Etard", detail: "PCC stops 1° alcohol at ALDEHYDE; KMnO4/K2Cr2O7 oxidizes 1° alcohol -> CARBOXYLIC ACID; Etard (CrO2Cl2) converts toluene -> benzaldehyde." },
  { cat: "Organic · Named Rxns", name: "Aldol, Cannizzaro, Hoffmann, Reimer-Tiemann", detail: "Aldol = alpha-H (dil NaOH). Cannizzaro = NO alpha-H (conc NaOH -> alcohol + salt). Hoffmann Bromamide = RCONH2 + Br2/KOH -> RNH2 (1 C less!). Reimer-Tiemann = Phenol + CHCl3/NaOH -> Salicylaldehyde." },
  { cat: "Organic · Tests", name: "Lucas, Tollens, Fehling, Iodoform, Hinsberg", detail: "Lucas (HCl+ZnCl2): 3° immediate turbidity, 2° ~5m, 1° no RT. Iodoform (I2+NaOH): CH3-CO- or CH3-CH(OH)- gives yellow CHI3. Hinsberg (PhSO2Cl): separates 1°, 2°, 3° amines." },
  { cat: "Inorganic · Trends", name: "Key Bond Angles, Magnetic & Color Orders", detail: "Bond angle: CH4 (109.5°) > NH3 (107°) > H2O (104.5°). Spin-only mu = sqrt(n(n+2)) BM. Crystal field splitting: CO > CN- > NH3 > H2O > F- > Cl- > I-." },
];

export const NEET_VALUES_FULL: { cat: string; item: string; value: string }[] = [
  { cat: "Human Phys", item: "Cardiac Output / Stroke Volume", value: "~5040 mL/min (~5 L) | 70 mL/beat x 72 bpm" },
  { cat: "Human Phys", item: "GFR (Glomerular Filtration Rate)", value: "125 mL/min (~180 L/day); ~99% reabsorbed (~1.5 L urine/day)" },
  { cat: "Human Phys", item: "Respiratory Volumes (TV, IRV, ERV, RV)", value: "TV = 500 mL | IRV = 2500–3000 mL | ERV = 1000–1100 mL | RV = 1100–1200 mL" },
  { cat: "Human Phys", item: "Blood Pressure, Hb, RBC, WBC, Platelets", value: "120/80 mmHg | Hb 12–16 g/100mL | RBC 5–5.5M | WBC 6000–8000 | Platelets 1.5–3.5L/mm^3" },
  { cat: "Human Phys", item: "Resting Membrane Potential & Pump", value: "-70 mV (Na+/K+ ATPase pumps 3 Na+ out, 2 K+ in)" },
  { cat: "Human Phys", item: "Urea Excreted & CO2 Removed Daily", value: "25–30 gm urea/day | ~200 mL CO2/min by lungs | ~15–20 mL O2 delivered per 100 mL blood" },
  { cat: "Genetics", item: "Human Genome Project Numbers", value: "3.1647 billion bp (~3x10^9) | ~30,000 genes | Dystrophin = 2.4M bases | <2% codes | Chr 1 = 2968 genes, Chr Y = 231" },
  { cat: "Genetics", item: "Meselson & Stahl (1958) / Hershey & Chase (1952)", value: "E. coli 15N/14N semiconservative DNA | T2 phage 32P/35S proved DNA is genetic material" },
  { cat: "Biotech", item: "1st Recombinant DNA & Insulin Year", value: "Stanley Cohen & Herbert Boyer (1972, Salmonella typhimurium) | Eli Lilly Humulin (1983)" },
  { cat: "Ecology", item: "Biodiversity Numbers & Hotspots", value: "34 global hotspots (<2% land area); 3 in India (Western Ghats & Sri Lanka, Indo-Burma, Himalaya); India = 2.4% land, 8.1% species" },
  { cat: "Ecology", item: "Summits & Environmental Acts", value: "Rio Earth Summit (1992) | Johannesburg (2002) | Montreal Protocol (1987, eff 1989) | Environment Act (1986) | Water Act (1974) | Air Act (1981)" },
  { cat: "Scientists", item: "Humboldt / Tilman / Paul Ehrlich / Robert May", value: "log S = log C + Z log A | Tilman (species richness -> stability) | Rivet Popper (Ehrlich) | ~7M species (May)" },
];

export const NEET_ALL_CHAPTERS_ROI: { id: string; subj: string; chap: string; tier: string; avgQ: string }[] = [
  // Biology (Class 11 & 12)
  { id: "c1", subj: "Botany", chap: "The Living World & Biological Classification", tier: "Tier-A", avgQ: "3–4 Qs" },
  { id: "c2", subj: "Botany", chap: "Plant Kingdom", tier: "Tier-A", avgQ: "3–4 Qs" },
  { id: "c3", subj: "Botany", chap: "Morphology & Anatomy of Flowering Plants", tier: "Tier-A", avgQ: "5–6 Qs" },
  { id: "c4", subj: "Botany", chap: "Cell: The Unit of Life & Cell Cycle / Division", tier: "Tier-A", avgQ: "6–8 Qs" },
  { id: "c5", subj: "Botany", chap: "Photosynthesis, Respiration & Plant Growth (PGRs)", tier: "Tier-A", avgQ: "6–8 Qs" },
  { id: "c6", subj: "Botany", chap: "Sexual Reproduction in Flowering Plants", tier: "Tier-A", avgQ: "3–5 Qs" },
  { id: "c7", subj: "Botany", chap: "Principles of Inheritance & Molecular Basis", tier: "Tier-A", avgQ: "8–11 Qs" },
  { id: "c8", subj: "Botany", chap: "Microbes in Human Welfare", tier: "Tier-B", avgQ: "2–3 Qs" },
  { id: "c9", subj: "Botany", chap: "Ecology (Organisms, Ecosystem, Biodiversity)", tier: "Tier-A", avgQ: "8–10 Qs" },
  { id: "c10", subj: "Zoology", chap: "Animal Kingdom & Structural Organisation (Frog/Tissues)", tier: "Tier-A", avgQ: "5–7 Qs" },
  { id: "c11", subj: "Zoology", chap: "Biomolecules", tier: "Tier-A", avgQ: "3–5 Qs" },
  { id: "c12", subj: "Zoology", chap: "Breathing, Body Fluids & Excretory System", tier: "Tier-A", avgQ: "6–8 Qs" },
  { id: "c13", subj: "Zoology", chap: "Locomotion, Neural Control & Endocrine System", tier: "Tier-A", avgQ: "6–8 Qs" },
  { id: "c14", subj: "Zoology", chap: "Human Reproduction & Reproductive Health", tier: "Tier-A", avgQ: "5–7 Qs" },
  { id: "c15", subj: "Zoology", chap: "Evolution & Human Health and Disease", tier: "Tier-A", avgQ: "5–7 Qs" },
  { id: "c16", subj: "Zoology", chap: "Biotechnology: Principles & Applications", tier: "Tier-A", avgQ: "7–9 Qs" },
  // Chemistry
  { id: "c17", subj: "Chemistry", chap: "Mole Concept, Atomic Structure & Thermodynamics", tier: "Tier-A", avgQ: "5–6 Qs" },
  { id: "c18", subj: "Chemistry", chap: "Equilibrium (Chemical + Ionic)", tier: "Tier-B", avgQ: "3–4 Qs" },
  { id: "c19", subj: "Chemistry", chap: "Solutions, Electrochemistry & Chemical Kinetics", tier: "Tier-A", avgQ: "6–8 Qs" },
  { id: "c20", subj: "Chemistry", chap: "Periodicity, Chemical Bonding & Coordination Comp.", tier: "Tier-A", avgQ: "7–9 Qs" },
  { id: "c21", subj: "Chemistry", chap: "p-Block & d/f-Block Elements", tier: "Tier-A", avgQ: "5–7 Qs" },
  { id: "c22", subj: "Chemistry", chap: "GOC, Hydrocarbons & Haloalkanes/Haloarenes", tier: "Tier-A", avgQ: "6–8 Qs" },
  { id: "c23", subj: "Chemistry", chap: "Alcohols, Aldehydes, Ketones, Acids, Amines & Biomol.", tier: "Tier-A", avgQ: "8–10 Qs" },
  // Physics
  { id: "c24", subj: "Physics", chap: "Units/Dim, Kinematics, Laws of Motion & Work-Energy", tier: "Tier-A", avgQ: "6–8 Qs" },
  { id: "c25", subj: "Physics", chap: "Rotational Motion, Gravitation & Properties of Matter", tier: "Tier-B", avgQ: "5–7 Qs" },
  { id: "c26", subj: "Physics", chap: "Thermal Physics (KTG + Thermo) & SHM/Waves", tier: "Tier-B", avgQ: "4–6 Qs" },
  { id: "c27", subj: "Physics", chap: "Electrostatics, Capacitance & Current Electricity", tier: "Tier-A", avgQ: "7–9 Qs" },
  { id: "c28", subj: "Physics", chap: "Moving Charges, Magnetism, EMI & Alternating Current", tier: "Tier-A", avgQ: "6–8 Qs" },
  { id: "c29", subj: "Physics", chap: "Ray & Wave Optics", tier: "Tier-A", avgQ: "4–6 Qs" },
  { id: "c30", subj: "Physics", chap: "Dual Nature, Atoms, Nuclei & Semiconductors", tier: "Tier-A", avgQ: "8–10 Qs" },
];
