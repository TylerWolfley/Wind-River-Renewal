// Run the actual browser script with test-only DOM and network fixtures.
// No real Formspree request or GA event is sent.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
const code = fs.readFileSync(new URL('../assets/script.js', import.meta.url), 'utf8');
function setup({url='https://windriverrenewal.com/quote/?service=vehicle-removal', result={ok:true,status:200,json:async()=>({ok:true})}, email='test@example.invalid', preview=false, valid=true}={}) {
  const events = {}, analytics = [], requests = [];
  const make=(value='')=>({value, customValidity:'', setCustomValidity(v){this.customValidity=v}, addEventListener(type,f){this[type]=f}});
  const elements={name:make('TEST ONLY'),contact:make(email),city_town:make('Test town'),job_details:make('Test job'),service_type:make(),access_notes:make(),timing:make(),photo_documentation:make()};
  for(const name of ['utm_source','utm_medium','utm_campaign','utm_term','utm_content'])elements[name]=make();
  const status={textContent:'',classList:{add(){},remove(){}},focus(){}}, button={textContent:'Send quote request',disabled:false}, heading={textContent:''}, fallback={hidden:true};
  const form={
    elements, action:'https://formspree.io/f/mqadaqdp',dataset:{trackLabel:'quote_request_form'},
    querySelector(sel){return {'.form-status':status,'[type="submit"]':button,'.form-fallback':fallback,'#quote-form-heading':heading}[sel]},
    querySelectorAll(){return [elements.name,elements.contact,elements.city_town,elements.job_details]},
    reportValidity(){return valid && !elements.contact.customValidity},
    addEventListener(type,f){events[type]=f},
  };
  const document={documentElement:{dataset:{preview:preview?'true':undefined}},querySelectorAll(sel){return sel==='.quote-form'?[form]:[]},querySelector(){return null},getElementById(){return null},addEventListener(){}};
  class Data extends Map{constructor(f){super(Object.entries(f.elements).map(([k,v])=>[k,v.value]))}}
  const fetch=async (href,options)=>{requests.push({href,options});if(result instanceof Error)throw result;return result};
  const context={window:{gtag:(...args)=>analytics.push(args),addEventListener(){}},document,location:new URL(url),URL,URLSearchParams,FormData:Data,AbortController,fetch,setTimeout,clearTimeout};
  vm.runInNewContext(code,context);
  return {elements,status,button,heading,fallback,analytics,requests,submit:()=>events.submit({preventDefault(){}})};
}
test('prefills chosen service, sends exactly one request, confirms only explicit acceptance',async()=>{
  const s=setup({url:'https://windriverrenewal.com/quote/?service=vehicle-removal&utm_source=google'});
  assert.equal(s.heading.textContent,'Vehicle removal quote');
  await Promise.all([s.submit(),s.submit()]);await s.submit();
  assert.equal(s.requests.length,1);assert.equal(s.requests[0].options.body.get('service_type'),'Vehicle removal');assert.equal(s.requests[0].options.body.get('utm_source'),'google');
  assert.equal(s.requests[0].options.body.get('email'),'test@example.invalid');assert.match(s.status.textContent,/request was sent/);
  assert.equal(s.analytics.length,1);assert.equal(s.analytics[0][1],'generate_lead');assert(!JSON.stringify(s.analytics).includes('test@example.invalid'));
});
test('rejects an invalid contact without fetching',async()=>{const s=setup({email:'abc'});await s.submit();assert.equal(s.requests.length,0);assert(s.elements.contact.customValidity)});
test('preview never submits even with valid details',async()=>{const s=setup({preview:true});await s.submit();assert.equal(s.requests.length,0);assert.match(s.status.textContent,/No inquiry was sent/);assert.equal(s.analytics.length,0)});
test('non-production host never submits',async()=>{const s=setup({url:'https://preview.example.invalid/quote/'});await s.submit();assert.equal(s.requests.length,0)});
test('unknown service query is ignored',()=>{const s=setup({url:'https://windriverrenewal.com/quote/?service=made-up'});assert.equal(s.elements.service_type.value,'');assert.equal(s.heading.textContent,'Your job details')});
for(const [title,result,regex] of [
 ['rate limit',{ok:false,status:429,json:async()=>({})},/busy/],
 ['server error',{ok:false,status:500,json:async()=>({ok:false})},/could not confirm/],
 ['ambiguous success',{ok:true,status:200,json:async()=>({})},/could not confirm/],
 ['network timeout',Object.assign(new Error('timeout'),{name:'AbortError'}),/timed out/],
 ['unexpected response',{ok:false,status:502,json:async()=>{throw new Error('not json')}},/could not confirm/],
])test(title+' keeps the customer data, offers fallback, and never records a lead',async()=>{
 const s=setup({result});await s.submit();assert.match(s.status.textContent,regex);assert.equal(s.fallback.hidden,false);assert.equal(s.button.disabled,false);assert.equal(s.analytics.length,0);assert.equal(s.elements.job_details.value,'Test job');
});
