import path from 'path';

async function testONNXLoading() {
  const { AutoTokenizer, AutoModelForTokenClassification, AutoModel, env } = await import('@xenova/transformers');
  
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = path.join(process.cwd(), 'models');

  console.log('--- 1. Testing Parser ONNX Model Loading (FP32) ---');
  const t0 = Date.now();
  const parserModel = await AutoModelForTokenClassification.from_pretrained('resume-parser-v3', {
    quantized: false
  });
  console.log(`✓ Parser FP32 loaded in ${Date.now() - t0}ms`);

  const parserTokenizer = await AutoTokenizer.from_pretrained('resume-parser-v3');
  const text = 'Muhammad Ali\nEmail: ali@example.com\nSkills: Python, TypeScript, PyTorch, Docker\nExperience: Senior ML Engineer at Google';
  const inputs = parserTokenizer(text, { return_offsets_mapping: true });
  console.log('Running Parser inference...');
  const t1 = Date.now();
  const outputs = await parserModel(inputs);
  const latency = Date.now() - t1;
  console.log(`✓ Parser inference completed in ${latency}ms`);
  console.log('Output keys:', Object.keys(outputs));
  console.log('logits dims:', outputs.logits.dims);

  console.log('\n--- 2. Testing Semantic MiniLM V1 ONNX Model Loading (FP32) ---');
  const t2 = Date.now();
  const embedderModel = await AutoModel.from_pretrained('semantic-minilm-v1', {
    quantized: false
  });
  console.log(`✓ Embedder FP32 loaded in ${Date.now() - t2}ms`);

  const embedderTokenizer = await AutoTokenizer.from_pretrained('semantic-minilm-v1');
  const embedInputs = embedderTokenizer('Senior Full-Stack Cloud Engineer with React and Node.js');
  console.log('Running Embedder inference...');
  const t3 = Date.now();
  const embedOutputs = await embedderModel(embedInputs);
  const embedLatency = Date.now() - t3;
  console.log(`✓ Embedder inference completed in ${embedLatency}ms`);
  console.log('Embedder output keys:', Object.keys(embedOutputs));
  if (embedOutputs.last_hidden_state) {
    console.log('last_hidden_state dims:', embedOutputs.last_hidden_state.dims);
  }
}

testONNXLoading().catch(console.error);
