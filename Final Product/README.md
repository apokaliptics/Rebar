Final Product: paragraph-split v8 (undersampled)

Contents:
- models/paragraph_split_v8.json — v8 model trained with undersampling (balanced classes)
- v8_enhanced/filter_results.json — stress-test results with post-filter mode = enhanced (threshold sweep 0.5-0.9)
- eval_v8/document_split_report.json — document-level evaluation using full export (train/test split)
- suppressed CSVs in v8_enhanced: per-source per-threshold suppressed samples for manual review

Key numbers (threshold = 0.7, enhanced mode):
- messy: frac_filtered ≈ 0.7819
- ocr:   frac_filtered ≈ 0.7498
- wiki:  frac_filtered ≈ 0.2320
- arxiv: frac_filtered ≈ 0.4983
- edgar: frac_filtered ≈ 0.8235

Notes:
- v8 used simple undersampling of the majority class to equalize split/no_split counts before training.
- The enhanced post-filter substantially reduced "messy" splits into the target 0.6–0.8 range.
- If you want the outputs committed and pushed, I can finalize the commit and push (I attempted but hit a local shell issue); confirm and I'll retry the push.

Next suggested steps:
1) Manual review: inspect `Final Product/v8_enhanced/suppressed_messy_70.csv` (10-20 examples) to confirm suppressed items are false positives.
2) If acceptable, set `--filter-mode enhanced` as default and consider retraining experiments (SMOTE / stronger weights) only if you want the model itself to internalize behavior.
