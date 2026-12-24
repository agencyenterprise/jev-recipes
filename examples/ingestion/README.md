# Inspect retained document text

From the repository root, run [`make build`](../README.md#run-a-workflow) followed by `node examples/ingestion/run.mjs`. The example uses offline fixtures.

[The workflow](workflow.mjs) preserves the input before calling [text-block-role](../../recipes/text-block-role/README.md) or [paragraph-boundary](../../recipes/paragraph-boundary/README.md). A block classification never removes text. A paragraph join requires a ready `continue` verdict. Ambiguity, low confidence, and provider failure preserve the boundary. Original objects, text, and offsets remain available in the result.

The caller owns extraction, reading order, native tags, exact offsets, whitespace, and the final merge. Use reliable native structure before requesting a model judgment. The helpers intentionally propose changes without executing them. Both recipes are experimental; their guides describe the saved evidence and its limits.
