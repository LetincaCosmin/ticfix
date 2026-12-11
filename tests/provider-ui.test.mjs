import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import {providerSections,providerActive} from '../src/lib/provider-navigation.ts';
import {providerProfileInput,selectedCategoryLabel} from '../src/lib/provider-profile.ts';
test('provider navigation keeps configuration aliases active and has no separate reviews destination',()=>{assert.equal(providerSections.length,6);assert.equal(providerSections.some(s=>s.href.includes('recenzii')),false);assert.equal(providerSections.find(s=>s.icon==='public').href,'profile');assert.equal(providerActive('/business/locatii','/business/afaceri'),true);assert.equal(providerActive('/business/facturare','/business/afaceri'),false);});
test('provider autosave payload rejects incomplete fields, unsafe URLs and financial or slug injection',()=>{const valid={businessId:'own',name:'TEST PROFILE',description:'',categoryId:'category',categoryIds:['category'],phone:'',publicEmail:'',website:'',facebook:'',instagram:'',tiktok:'',otherLink:''};assert.equal(providerProfileInput.safeParse(valid).success,true);for(const edit of [{name:'x'},{categoryIds:[]},{publicEmail:'invalid'},{website:'javascript:alert(1)'},{slug:'changed'},{billingWelcomeUsed:0}])assert.equal(providerProfileInput.safeParse({...valid,...edit}).success,false);assert.equal(selectedCategoryLabel(1),'1 categorie selectată');assert.equal(selectedCategoryLabel(2),'2 categorii selectate');});

const logoutSource=ts.transpileModule(await readFile('src/components/logout-button.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
for(const collapsed of [false,true])test(`provider logout preserves the authenticated API flow when collapsed=${collapsed}`,async()=>{
 const calls=[],states=[],exports={},router={replace:path=>calls.push(['replace',path]),refresh:()=>calls.push(['refresh'])},element=(type,props)=>({type,props});
 const context={exports,require:name=>name==='react'?{useState:initial=>[initial,v=>states.push(v)]}:name==='next/navigation'?{useRouter:()=>router}:name==='lucide-react'?{LogOut:'logout-icon'}:{jsx:element,jsxs:element,Fragment:'fragment'},fetch:async(url,input)=>{calls.push([url,JSON.parse(input.body)]);return {ok:true};}};
 vm.runInNewContext(logoutSource,context);const tree=exports.LogoutButton({provider:true,collapsed}),button=tree.props.children[0];assert.equal(button.props['aria-label'],'Deconectare');assert.equal(button.props.children[0].type,'logout-icon');await button.props.onClick();assert.equal(calls[0][0],'/api/auth');assert.equal(calls[0][1].mode,'logout');assert.equal(calls[1][1],'/login');assert.equal(calls[2][0],'refresh');assert.equal(states[0],true);
});
