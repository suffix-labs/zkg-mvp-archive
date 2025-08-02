---
sidebar_position: 3
---

# Examples

## Medical Research Example: Alzheimer's Disease Study

**The Problem:** A researcher wants to study how the APOE4 gene variant affects cognitive decline, but participants are reluctant to share full genomic data due to privacy concerns about insurance discrimination.

### Traditional Approach Issues:

- Participants must share complete genetic files
- Risk of data breaches exposing entire genome
- Insurance/employment discrimination fears
- Family members affected by shared genetic data

### Using DynamicProof Solution:

**Step 1: Researcher defines criteria**

```javascript
// APOE4 variant: rs429358, position 19045411, C→T
apoe4Proof := NewDynamicProof(19045411, "C", "T")
```

**Step 2: Participants generate proofs**

```javascript
// Participant with APOE4 generates proof
err := apoe4Proof.Generate("my_genome.vcf", "proving.key", "apoe4_positive.proof")
// Success - they have the variant

// Participant without APOE4 tries to generate proof
err := apoe4Proof.Generate("my_genome.vcf", "proving.key", "apoe4_negative.proof")
// Fails - they don't have the variant, so no proof generated
```

**Step 3: Research enrollment**

- APOE4 carriers: Submit valid proofs, join high-risk cohort
- Non-carriers: Cannot generate proofs, join control group
- Researcher: Gets verified genetic status without seeing raw genomic data

### Benefits for the Researcher:

1. **Higher Participation:** People more willing to join knowing their full genome stays private
2. **Verified Data:** Can't fake genetic status - only real carriers can generate valid proofs
3. **Regulatory Compliance:** Easier to meet privacy regulations (GDPR, HIPAA)
4. **Reduced Liability:** Don't store sensitive genomic data that could be breached

### Benefits for Participants:

1. **Privacy Protection:** Only reveal the specific variant needed for the study
2. **No Discrimination Risk:** Insurance companies can't access full genetic profile
3. **Family Protection:** Shared family genetics aren't exposed
4. **Control:** Participants decide exactly what genetic information to prove

### Real Impact:

This could increase participation in genetic research by 40-60%, accelerating medical discoveries while protecting individual privacy - a true win-win for advancing science responsibly.
