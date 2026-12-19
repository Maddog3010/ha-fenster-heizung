/* next2 – neue Oberfläche (Lit + TypeScript). Automatisch aus frontend-next2/ erzeugt (esbuild). Nicht von Hand ändern. */
"use strict";(()=>{var pt=globalThis,dt=pt.ShadowRoot&&(pt.ShadyCSS===void 0||pt.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,At=Symbol(),Ft=new WeakMap,W=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==At)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(dt&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=Ft.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&Ft.set(e,t))}return t}toString(){return this.cssText}},ut=r=>new W(typeof r=="string"?r:r+"",void 0,At),p=(r,...t)=>{let e=r.length===1?r[0]:t.reduce((s,i,a)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[a+1],r[0]);return new W(e,r,At)},Gt=(r,t)=>{if(dt)r.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=pt.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,r.appendChild(s)}},Et=dt?r=>r:r=>r instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return ut(e)})(r):r;var{is:ye,defineProperty:ke,getOwnPropertyDescriptor:_e,getOwnPropertyNames:Ae,getOwnPropertySymbols:Ee,getPrototypeOf:ze}=Object,ft=globalThis,Kt=ft.trustedTypes,Se=Kt?Kt.emptyScript:"",Me=ft.reactiveElementPolyfillSupport,B=(r,t)=>r,zt={toAttribute(r,t){switch(t){case Boolean:r=r?Se:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,t){let e=r;switch(t){case Boolean:e=r!==null;break;case Number:e=r===null?null:Number(r);break;case Object:case Array:try{e=JSON.parse(r)}catch{e=null}}return e}},Yt=(r,t)=>!ye(r,t),Xt={attribute:!0,type:String,converter:zt,reflect:!1,useDefault:!1,hasChanged:Yt};Symbol.metadata??=Symbol("metadata"),ft.litPropertyMetadata??=new WeakMap;var M=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=Xt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&ke(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:a}=_e(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:i,set(o){let b=i?.call(this);a?.call(this,o),this.requestUpdate(t,b,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??Xt}static _$Ei(){if(this.hasOwnProperty(B("elementProperties")))return;let t=ze(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(B("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(B("properties"))){let e=this.properties,s=[...Ae(e),...Ee(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(Et(i))}else t!==void 0&&e.push(Et(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Gt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let a=(s.converter?.toAttribute!==void 0?s.converter:zt).toAttribute(e,s.type);this._$Em=t,a==null?this.removeAttribute(i):this.setAttribute(i,a),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let a=s.getPropertyOptions(i),o=typeof a.converter=="function"?{fromAttribute:a.converter}:a.converter?.fromAttribute!==void 0?a.converter:zt;this._$Em=i;let b=o.fromAttribute(e,a.type);this[i]=b??this._$Ej?.get(i)??b,this._$Em=null}}requestUpdate(t,e,s,i=!1,a){if(t!==void 0){let o=this.constructor;if(i===!1&&(a=this[t]),s??=o.getPropertyOptions(t),!((s.hasChanged??Yt)(a,e)||s.useDefault&&s.reflect&&a===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:a},o){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),a!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,a]of this._$Ep)this[i]=a;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,a]of s){let{wrapped:o}=a,b=this[i];o!==!0||this._$AL.has(i)||b===void 0||this.C(i,void 0,a,b)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};M.elementStyles=[],M.shadowRootOptions={mode:"open"},M[B("elementProperties")]=new Map,M[B("finalized")]=new Map,Me?.({ReactiveElement:M}),(ft.reactiveElementVersions??=[]).push("2.1.2");var Rt=globalThis,Zt=r=>r,mt=Rt.trustedTypes,Jt=mt?mt.createPolicy("lit-html",{createHTML:r=>r}):void 0,ie="$lit$",T=`lit$${Math.random().toFixed(9).slice(2)}$`,ne="?"+T,Ce=`<${ne}>`,P=document,q=()=>P.createComment(""),V=r=>r===null||typeof r!="object"&&typeof r!="function",Pt=Array.isArray,Te=r=>Pt(r)||typeof r?.[Symbol.iterator]=="function",St=`[ 	
\f\r]`,I=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Qt=/-->/g,te=/>/g,L=RegExp(`>|${St}(?:([^\\s"'>=/]+)(${St}*=${St}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),ee=/'/g,se=/"/g,ae=/^(?:script|style|textarea|title)$/i,Ht=r=>(t,...e)=>({_$litType$:r,strings:t,values:e}),n=Ht(1),E=Ht(2),Ge=Ht(3),C=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),re=new WeakMap,R=P.createTreeWalker(P,129);function oe(r,t){if(!Pt(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return Jt!==void 0?Jt.createHTML(t):t}var Ne=(r,t)=>{let e=r.length-1,s=[],i,a=t===2?"<svg>":t===3?"<math>":"",o=I;for(let b=0;b<e;b++){let f=r[b],g,m,u=-1,w=0;for(;w<f.length&&(o.lastIndex=w,m=o.exec(f),m!==null);)w=o.lastIndex,o===I?m[1]==="!--"?o=Qt:m[1]!==void 0?o=te:m[2]!==void 0?(ae.test(m[2])&&(i=RegExp("</"+m[2],"g")),o=L):m[3]!==void 0&&(o=L):o===L?m[0]===">"?(o=i??I,u=-1):m[1]===void 0?u=-2:(u=o.lastIndex-m[2].length,g=m[1],o=m[3]===void 0?L:m[3]==='"'?se:ee):o===se||o===ee?o=L:o===Qt||o===te?o=I:(o=L,i=void 0);let A=o===L&&r[b+1].startsWith("/>")?" ":"";a+=o===I?f+Ce:u>=0?(s.push(g),f.slice(0,u)+ie+f.slice(u)+T+A):f+T+(u===-2?b:A)}return[oe(r,a+(r[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},F=class r{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let a=0,o=0,b=t.length-1,f=this.parts,[g,m]=Ne(t,e);if(this.el=r.createElement(g,s),R.currentNode=this.el.content,e===2||e===3){let u=this.el.content.firstChild;u.replaceWith(...u.childNodes)}for(;(i=R.nextNode())!==null&&f.length<b;){if(i.nodeType===1){if(i.hasAttributes())for(let u of i.getAttributeNames())if(u.endsWith(ie)){let w=m[o++],A=i.getAttribute(u).split(T),H=/([.?@])?(.*)/.exec(w);f.push({type:1,index:a,name:H[2],strings:A,ctor:H[1]==="."?Ct:H[1]==="?"?Tt:H[1]==="@"?Nt:D}),i.removeAttribute(u)}else u.startsWith(T)&&(f.push({type:6,index:a}),i.removeAttribute(u));if(ae.test(i.tagName)){let u=i.textContent.split(T),w=u.length-1;if(w>0){i.textContent=mt?mt.emptyScript:"";for(let A=0;A<w;A++)i.append(u[A],q()),R.nextNode(),f.push({type:2,index:++a});i.append(u[w],q())}}}else if(i.nodeType===8)if(i.data===ne)f.push({type:2,index:a});else{let u=-1;for(;(u=i.data.indexOf(T,u+1))!==-1;)f.push({type:7,index:a}),u+=T.length-1}a++}}static createElement(t,e){let s=P.createElement("template");return s.innerHTML=t,s}};function U(r,t,e=r,s){if(t===C)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,a=V(t)?void 0:t._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(r),i._$AT(r,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=U(r,i._$AS(r,t.values),i,s)),t}var Mt=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??P).importNode(e,!0);R.currentNode=i;let a=R.nextNode(),o=0,b=0,f=s[0];for(;f!==void 0;){if(o===f.index){let g;f.type===2?g=new G(a,a.nextSibling,this,t):f.type===1?g=new f.ctor(a,f.name,f.strings,this,t):f.type===6&&(g=new Lt(a,this,t)),this._$AV.push(g),f=s[++b]}o!==f?.index&&(a=R.nextNode(),o++)}return R.currentNode=P,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},G=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=U(this,t,e),V(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==C&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Te(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&V(this._$AH)?this._$AA.nextSibling.data=t:this.T(P.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=F.createElement(oe(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let a=new Mt(i,this),o=a.u(this.options);a.p(e),this.T(o),this._$AH=a}}_$AC(t){let e=re.get(t.strings);return e===void 0&&re.set(t.strings,e=new F(t)),e}k(t){Pt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let a of t)i===e.length?e.push(s=new r(this.O(q()),this.O(q()),this,this.options)):s=e[i],s._$AI(a),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=Zt(t).nextSibling;Zt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},D=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,a){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=a,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=l}_$AI(t,e=this,s,i){let a=this.strings,o=!1;if(a===void 0)t=U(this,t,e,0),o=!V(t)||t!==this._$AH&&t!==C,o&&(this._$AH=t);else{let b=t,f,g;for(t=a[0],f=0;f<a.length-1;f++)g=U(this,b[s+f],e,f),g===C&&(g=this._$AH[f]),o||=!V(g)||g!==this._$AH[f],g===l?t=l:t!==l&&(t+=(g??"")+a[f+1]),this._$AH[f]=g}o&&!i&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},Ct=class extends D{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}},Tt=class extends D{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}},Nt=class extends D{constructor(t,e,s,i,a){super(t,e,s,i,a),this.type=5}_$AI(t,e=this){if((t=U(this,t,e,0)??l)===C)return;let s=this._$AH,i=t===l&&s!==l||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,a=t!==l&&(s===l||i);i&&this.element.removeEventListener(this.name,this,s),a&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Lt=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){U(this,t)}};var Le=Rt.litHtmlPolyfillSupport;Le?.(F,G),(Rt.litHtmlVersions??=[]).push("3.3.3");var le=(r,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let a=e?.renderBefore??null;s._$litPart$=i=new G(t.insertBefore(q(),a),a,void 0,e??{})}return i._$AI(r),i};var Ot=globalThis,c=class extends M{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=le(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return C}};c._$litElement$=!0,c.finalized=!0,Ot.litElementHydrateSupport?.({LitElement:c});var Re=Ot.litElementPolyfillSupport;Re?.({LitElement:c});(Ot.litElementVersions??=[]).push("4.2.2");function d(r,t){customElements.get(r)||customElements.define(r,t)}var K=class extends c{constructor(){super(),this.version=""}render(){return n`<b>next2</b><span>Werkzeug bereit${this.version?n` · ${this.version}`:""}</span>`}};K.properties={version:{type:String}},K.styles=p`
    :host { display: inline-flex; align-items: center; gap: 8px; font: 600 13px/1.2 Roboto, Arial, sans-serif; color: var(--primary-text-color, #e8eef7); }
    b { color: #2dd4bf; }
  `;d("sw-hallo",K);var gt={dunkel:{grund:"#0b0f15",flaeche1:"#121821",flaeche2:"#18202b",flaeche3:"#202a37",linie:"rgba(255,255,255,.07)",linie2:"rgba(255,255,255,.12)",text:"#e8eef7",leise:"#8b98ab",leiser:"#5d6a7d"},hell:{grund:"#eef2f7",flaeche1:"#ffffff",flaeche2:"#f3f6fa",flaeche3:"#e3e8ef",linie:"rgba(15,23,42,.08)",linie2:"rgba(15,23,42,.14)",text:"#0f172a",leise:"#5b6b80",leiser:"#94a3b8"}},bt={dunkel:{akzent:"#2dd4bf","auf-akzent":"#042f2a",sonne:"#fbbf24",gut:"#34d399",schlecht:"#f87171",info:"#60a5fa",warnung:"#fb923c"},hell:{akzent:"#0d9488","auf-akzent":"#ffffff",sonne:"#b45309",gut:"#047857",schlecht:"#dc2626",info:"#2563eb",warnung:"#c2410c"}},Ut={st:"#6f97e8",gr:"#60a5fa",fh:"#fb923c",ww:"#f87171",en:"#facc15",gs:"#fbbf24",lu:"#67e8f9",rb:"#c4b5fd",wp:"#ef4444",ev:"#60a5fa",wx:"#38bdf8",ga:"#4ade80",sf:"#f43f5e",pl:"#06b6d4",bt:"#a78bfa",dt:"#e879f9",wa:"#94a3b8",sp:"#fde047",mu:"#84cc16",li:"#fde68a",ef:"#2dd4bf",ab:"#34d399",sr:"#c084fc",mk:"#f472b6"},wt={familie:'Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif',anzeige:"700 40px/1.1",titel:"700 24px/1.2",abschnitt:"600 17px/1.3",text:"500 14px/1.45",klein:"500 12px/1.4",etikett:"700 10.5px/1.3"},Dt={1:"4px",2:"8px",3:"12px",4:"16px",6:"24px",8:"32px",12:"48px"},jt={chip:"999px",knopf:"12px",karte:"18px",flaeche:"22px"},he={dunkel:{ebene1:"0 4px 14px rgba(0,0,0,.25)",ebene2:"0 12px 30px rgba(0,0,0,.5)"},hell:{ebene1:"0 2px 8px rgba(15,23,42,.06)",ebene2:"0 12px 30px rgba(15,23,42,.14)"}},Wt={schnell:"120ms",normal:"220ms",ruhig:"600ms",kurve:"cubic-bezier(.2,.8,.2,1)"},Bt=(r,t)=>`--sw-${r}: var(--sw-thema-${r}, ${t});`,z=(r,t="")=>Object.entries(r).map(([e,s])=>Bt(t+e,s)).join(`
  `),Pe=Object.entries(wt).filter(([r])=>r!=="familie").map(([r,t])=>Bt(`schrift-${r}`,`${t} var(--sw-schrift-familie)`)).join(`
  `),vt=`
:host {
  ${z(gt.dunkel)}
  ${z(bt.dunkel)}
  ${z(Ut,"modul-")}
  ${Bt("schrift-familie",wt.familie)}
  ${Pe}
  ${z(Dt,"abstand-")}
  ${z(jt,"rund-")}
  ${z(he.dunkel,"schatten-")}
  ${z(Wt,"zeit-")}
  color-scheme: dark;
}
:host([hell]) {
  ${z(gt.hell)}
  ${z(bt.hell)}
  ${z(he.hell,"schatten-")}
  color-scheme: light;
}
@media (prefers-reduced-motion: reduce) {
  :host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }
}`,ce=p`${ut(vt)}`,pe=[...vt.matchAll(/(--sw-[a-z0-9-]+):/g)].map(r=>r[1]).filter((r,t,e)=>e.indexOf(r)===t);var X=class extends c{constructor(){super(),this.hell=!1}render(){return n`<slot></slot>`}};X.properties={hell:{type:Boolean,reflect:!0}},X.styles=[ce,p`
    :host { display: block; background: var(--sw-grund); color: var(--sw-text); font: var(--sw-schrift-text); }
  `];d("sw-wurzel",X);var xt=class extends c{render(){let t=e=>n`<div class="feld"><i style="background:var(--sw-${e})"></i><b>${e}</b><small>--sw-${e}</small></div>`;return n`
      <div class="zwei">
        <div>
          <section><h2>Flächen und Text</h2><div class="reihe">${Object.keys(gt.dunkel).map(t)}</div></section>
          <section><h2>Bedeutung</h2><div class="reihe">${Object.keys(bt.dunkel).map(t)}</div></section>
          <section><h2>Module</h2><div class="reihe">${Object.keys(Ut).map(e=>n`<span class="modul" style="border-color:var(--sw-modul-${e})">${e}</span>`)}</div></section>
        </div>
        <div>
          <section class="schrift"><h2>Schrift</h2>${Object.keys(wt).filter(e=>e!=="familie").map(e=>n`<div><code>${e}</code><span style="font:var(--sw-schrift-${e})${e==="etikett"?";letter-spacing:.12em;text-transform:uppercase":""}">${e==="anzeige"?"71 %":"Strom & Wärme"}</span></div>`)}</section>
          <section><h2>Abstände · Rundungen · Bewegung</h2>
            <div class="reihe" style="align-items:flex-end">${Object.keys(Dt).map(e=>n`<i class="ab" style="width:var(--sw-abstand-${e});height:var(--sw-abstand-${e})"></i>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3)">${Object.keys(jt).map(e=>n`<div class="rund" style="border-radius:var(--sw-rund-${e})">${e}</div>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3);font:var(--sw-schrift-klein);color:var(--sw-leise)">${Object.entries(Wt).map(([e,s])=>e==="kurve"?l:n`<span>${e} ${s}</span>`)}</div>
          </section>
        </div>
      </div>`}};xt.styles=p`
    :host { display: block; padding: var(--sw-abstand-6); }
    h2 { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 0 0 var(--sw-abstand-3); }
    section { background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: var(--sw-abstand-4); margin-bottom: var(--sw-abstand-4); box-shadow: var(--sw-schatten-ebene1); }
    .reihe { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); }
    .feld { width: 96px; }
    .feld i { display: block; height: 44px; border-radius: var(--sw-rund-knopf); border: 1px solid var(--sw-linie2); }
    .feld b { display: block; font: var(--sw-schrift-klein); font-weight: 700; margin-top: var(--sw-abstand-1); }
    .feld small { font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .modul { display: flex; align-items: center; gap: var(--sw-abstand-2); font: var(--sw-schrift-klein); padding: var(--sw-abstand-1) var(--sw-abstand-2); border-left: 4px solid; border-radius: 8px; background: var(--sw-flaeche2); }
    .schrift div { display: flex; align-items: baseline; gap: var(--sw-abstand-4); padding: var(--sw-abstand-1) 0; border-bottom: 1px solid var(--sw-linie); }
    .schrift code { width: 110px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .ab { background: color-mix(in srgb, var(--sw-akzent) 35%, transparent); border: 1px solid var(--sw-akzent); }
    .rund { width: 84px; height: 44px; border: 1.5px solid var(--sw-akzent); display: grid; place-items: center; font: var(--sw-schrift-klein); color: var(--sw-akzent); }
    .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sw-abstand-4); }
  `;d("sw-token-tafel",xt);var $t=class extends c{render(){return n`<slot></slot>`}};$t.styles=p`:host { display: block; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }`;d("sw-etikett",$t);var y=r=>r&&r!=="neutral"?`var(--sw-${r})`:"var(--sw-leise)",$=p`
  :focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
`;function x(r,t,e={}){r.dispatchEvent(new CustomEvent(t,{detail:e,bubbles:!0,composed:!0}))}var Y=class extends c{constructor(){super(),this.art="neutral",this.punkt=!1}updated(){this.style.setProperty("--c",y(this.art))}render(){return n`${this.punkt?n`<i></i>`:""}<slot></slot>`}};Y.properties={art:{type:String,reflect:!0},punkt:{type:Boolean}},Y.styles=p`
    :host { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: var(--sw-rund-chip);
      font: var(--sw-schrift-klein); font-weight: 600; white-space: nowrap; color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
      background: color-mix(in srgb, var(--c) 14%, transparent); box-sizing: border-box; }
    :host([art="neutral"]), :host(:not([art])) { color: var(--sw-text); border-color: var(--sw-linie2); background: transparent; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
    :host([art="neutral"]) i, :host(:not([art])) i { background: var(--sw-leise); }
  `;d("sw-chip",Y);var de={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},ue=r=>(...t)=>({_$litDirective$:r,values:t}),yt=class{constructor(t){}get _$AU(){return this._$AM._$AU}_$AT(t,e,s){this._$Ct=t,this._$AM=e,this._$Ci=s}_$AS(t,e){return this.update(t,e)}update(t,e){return this.render(...e)}};var Z=class extends yt{constructor(t){if(super(t),this.it=l,t.type!==de.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(t){if(t===l||t==null)return this._t=void 0,this.it=t;if(t===C)return t;if(typeof t!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(t===this.it)return this._t;this.it=t;let e=[t];return e.raw=e,this._t={_$litType$:this.constructor.resultType,strings:e,values:[]}}};Z.directiveName="unsafeHTML",Z.resultType=1;var fe=ue(Z);var It=null;function me(r,t){if(!It){let e=customElements.get("fenster-heizung-panel");if(!e)return"";It=Object.create(e.prototype)}try{return It._gx(r,t)||""}catch{return""}}var J=class extends c{constructor(){super(),this.name="",this.groesse=24}render(){let t=me(this.name,this.groesse);return t?n`${fe(t)}`:n`<span style="width:${this.groesse}px;height:${this.groesse}px"></span>${l}`}};J.properties={name:{type:String},groesse:{type:Number}},J.styles=p`:host { display: inline-grid; place-items: center; flex: none; line-height: 0; } svg { display: block; }`;d("sw-symbol",J);var Q=class extends c{constructor(){super(),this.art="normal",this.gesperrt=!1,this.symbol="",this.klein=!1}_klick(t){this.gesperrt&&(t.stopPropagation(),t.preventDefault())}render(){return n`<button part="knopf" ?disabled=${this.gesperrt} aria-disabled=${this.gesperrt?"true":"false"} @click=${this._klick}>${this.symbol?n`<sw-symbol name=${this.symbol} groesse=${this.klein?16:20}></sw-symbol>`:l}<slot></slot></button>`}};Q.properties={art:{type:String,reflect:!0},gesperrt:{type:Boolean,reflect:!0},symbol:{type:String},klein:{type:Boolean,reflect:!0}},Q.styles=[$,p`
    :host { display: inline-flex; }
    button { display: inline-flex; align-items: center; gap: var(--sw-abstand-2); height: 36px; padding: 0 16px; border-radius: var(--sw-rund-knopf);
      font: var(--sw-schrift-text); font-weight: 600; cursor: pointer; border: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); color: var(--sw-text);
      transition: background var(--sw-zeit-schnell) var(--sw-zeit-kurve), transform var(--sw-zeit-schnell); }
    button:hover { background: var(--sw-flaeche3); }
    button:active { transform: scale(.98); }
    :host([klein]) button { height: 28px; padding: 0 12px; font: var(--sw-schrift-klein); font-weight: 600; }
    :host([art="haupt"]) button { background: var(--sw-akzent); border-color: var(--sw-akzent); color: var(--sw-auf-akzent); }
    :host([art="haupt"]) button:hover { background: color-mix(in srgb, var(--sw-akzent) 88%, #fff); }
    :host([art="leise"]) button { background: transparent; }
    :host([art="gefahr"]) button { color: var(--sw-schlecht); border-color: color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: transparent; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; transform: none; }
  `];d("sw-knopf",Q);var tt=class extends c{constructor(){super(),this.optionen=[],this.wert="",this.beschriftung=""}_setze(t){t!==this.wert&&(this.wert=t,x(this,"sw-wechsel",{wert:t}))}_taste(t){let e=this.optionen.findIndex(a=>a.wert===this.wert),s=t.key==="ArrowRight"?1:t.key==="ArrowLeft"?-1:0;if(!s||!this.optionen.length)return;t.preventDefault();let i=this.optionen[(e+s+this.optionen.length)%this.optionen.length];this._setze(i.wert),this.updateComplete.then(()=>this.renderRoot.querySelector('[aria-checked="true"]')?.focus())}render(){return n`<div role="radiogroup" aria-label=${this.beschriftung||"Auswahl"} @keydown=${this._taste}>${this.optionen.map(t=>n`
      <button role="radio" aria-checked=${t.wert===this.wert?"true":"false"} tabindex=${t.wert===this.wert?0:-1} @click=${()=>this._setze(t.wert)}>${t.text}</button>`)}</div>`}};tt.properties={optionen:{type:Array},wert:{type:String,reflect:!0},beschriftung:{type:String}},tt.styles=[$,p`
    :host { display: inline-flex; }
    div { display: flex; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-knopf); padding: 3px; gap: 2px; }
    button { border: 0; background: none; color: var(--sw-leise); font: var(--sw-schrift-text); font-weight: 600; padding: 6px 14px; border-radius: 9px; cursor: pointer;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    button[aria-checked="true"] { background: var(--sw-flaeche3); color: var(--sw-text); }
  `];d("sw-umschalter",tt);var et=class extends c{constructor(){super(),this.an=!1,this.gesperrt=!1,this.beschriftung=""}_um(){this.gesperrt||(this.an=!this.an,x(this,"sw-wechsel",{an:this.an}))}render(){return n`<button role="switch" aria-checked=${this.an?"true":"false"} aria-label=${this.beschriftung||"Schalter"} ?disabled=${this.gesperrt} @click=${this._um}></button>`}};et.properties={an:{type:Boolean,reflect:!0},gesperrt:{type:Boolean,reflect:!0},beschriftung:{type:String}},et.styles=[$,p`
    :host { display: inline-flex; }
    button { width: 46px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; cursor: pointer; background: var(--sw-flaeche3);
      transition: background var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    button::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: var(--sw-leise);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), background var(--sw-zeit-normal); }
    :host([an]) button { background: var(--sw-akzent); }
    :host([an]) button::after { transform: translateX(18px); background: #fff; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; }
  `];d("sw-schalter",et);var st=class extends c{constructor(){super(),this.titel="",this.symbol="",this.wert="",this.einheit="",this.art="neutral",this.zustand="normal",this.hinweis="",this.aktion="",this.unter=""}_aktion(){x(this,"sw-aktion",{titel:this.titel,zustand:this.zustand})}_kopf(){return n`<div class="h">${this.symbol?n`<sw-symbol name=${this.symbol} groesse="26"></sw-symbol>`:l}<span>${this.titel}</span></div>`}render(){let t=this.zustand;return t==="laedt"?n`<div class="k" aria-busy="true" aria-label=${`${this.titel} lädt`}><div class="h"><span class="sk" style="width:26px;height:26px;border-radius:50%"></span><span class="sk" style="width:90px;height:12px"></span></div>
        <span class="sk" style="width:110px;height:28px;margin-top:4px"></span><span class="sk" style="width:100%;height:22px;margin-top:auto"></span></div>`:t==="fehler"?n`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="w" style="color:var(--sw-leise)">—</div>
        <div class="f">${this.hinweis||"Kein Wert"}</div>${this.aktion?n`<sw-knopf klein @click=${this._aktion}>${this.aktion}</sw-knopf>`:l}</div>`:t==="leer"?n`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="l">${this.hinweis||"Noch nicht eingerichtet."}</div>
        ${this.aktion?n`<sw-knopf art="haupt" klein @click=${this._aktion}>＋ ${this.aktion}</sw-knopf>`:l}</div>`:n`<div class="k" role="group" aria-label=${`${this.titel}: ${this.wert} ${this.einheit}`}>${this._kopf()}
      <div class="w" style="color:${this.art==="neutral"?"var(--sw-text)":y(this.art)}">${this.wert}${this.einheit?n`<small>${this.einheit}</small>`:l}</div>
      ${this.unter?n`<div class="u">${this.unter}</div>`:l}<slot name="verlauf"></slot></div>`}};st.properties={titel:{type:String},symbol:{type:String},wert:{type:String},einheit:{type:String},art:{type:String},zustand:{type:String,reflect:!0},hinweis:{type:String},aktion:{type:String},unter:{type:String}},st.styles=p`
    :host { display: block; }
    .k { background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 14px 16px;
      display: flex; flex-direction: column; gap: 6px; min-height: 132px; box-sizing: border-box; }
    :host([zustand="fehler"]) .k { border-color: color-mix(in srgb, var(--sw-schlecht) 45%, transparent); }
    :host([zustand="leer"]) .k { border-style: dashed; }
    .h { display: flex; align-items: center; gap: 10px; font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); min-height: 26px; }
    .w { font: var(--sw-schrift-anzeige); font-size: 28px; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
    .w small { font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-leise); margin-left: 3px; }
    .u { font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .f { font: var(--sw-schrift-klein); color: var(--sw-schlecht); }
    .l { font: var(--sw-schrift-text); color: var(--sw-leise); }
    .sk { border-radius: 8px; background: linear-gradient(90deg, var(--sw-flaeche2), var(--sw-flaeche3), var(--sw-flaeche2)); background-size: 200% 100%;
      animation: glanz 1.4s linear infinite; }
    @keyframes glanz { to { background-position: -200% 0; } }
    @media (prefers-reduced-motion: reduce) { .sk { animation: none; } }
    ::slotted([slot="verlauf"]) { display: block; margin-top: auto; }
    sw-knopf { margin-top: auto; align-self: flex-start; }
  `;d("sw-kennzahl",st);var rt=class extends c{constructor(){super(),this.symbol="",this.titel="",this.unter="",this.wert="",this.oeffnen=!1}_los(){this.oeffnen&&x(this,"sw-oeffnen",{titel:this.titel})}_taste(t){this.oeffnen&&(t.key==="Enter"||t.key===" ")&&(t.preventDefault(),this._los())}render(){return n`<div class="z" role=${this.oeffnen?"button":"listitem"} tabindex=${this.oeffnen?0:-1} @click=${this._los} @keydown=${this._taste}>
      ${this.symbol?n`<sw-symbol name=${this.symbol} groesse="30"></sw-symbol>`:l}
      <div class="t"><b>${this.titel}</b>${this.unter?n`<small>${this.unter}</small>`:l}</div>
      ${this.wert?n`<span class="w">${this.wert}</span>`:l}<slot name="ende"></slot>${this.oeffnen?n`<span class="p" aria-hidden="true">›</span>`:l}</div>`}};rt.properties={symbol:{type:String},titel:{type:String},unter:{type:String},wert:{type:String},oeffnen:{type:Boolean,reflect:!0}},rt.styles=[$,p`
    :host { display: block; }
    .z { display: flex; align-items: center; gap: 12px; padding: 10px 0; min-height: 44px; box-sizing: border-box; }
    :host([oeffnen]) .z { cursor: pointer; border-radius: 10px; }
    :host([oeffnen]) .z:hover { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    .t { flex: 1; min-width: 0; }
    b { display: block; font: var(--sw-schrift-text); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .w { font: var(--sw-schrift-abschnitt); font-variant-numeric: tabular-nums; }
    .p { color: var(--sw-leise); font-size: 18px; line-height: 1; }
    ::slotted([slot="ende"]) { flex: none; }
  `];d("sw-zeile",rt);var it=class extends c{constructor(){super(),this.titel=""}render(){return n`${this.titel?n`<div class="e">${this.titel}</div>`:l}<div role="list"><slot></slot></div>`}};it.properties={titel:{type:String}},it.styles=p`
    :host { display: block; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 12px 16px 4px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 0 4px; }
    ::slotted(sw-zeile:not(:last-child)) { border-bottom: 1px solid var(--sw-linie); }
  `;d("sw-liste",it);var nt=class extends c{constructor(){super(),this.wert=0,this.art="akzent",this.groesse=80,this.text="",this.symbol="",this.beschriftung=""}render(){let t=this.groesse,e=Math.max(4,Math.round(t*.11)),s=(t-e)/2,i=2*Math.PI*s,a=Math.max(0,Math.min(100,Number(this.wert)||0)),o=i*a/100;return n`<svg width=${t} height=${t} viewBox="0 0 ${t} ${t}" role="img" aria-label=${this.beschriftung||`${Math.round(a)} %`}>
        ${E`<circle cx=${t/2} cy=${t/2} r=${s} fill="none" stroke="var(--sw-flaeche3)" stroke-width=${e}></circle>
        <circle class="v" cx=${t/2} cy=${t/2} r=${s} fill="none" stroke=${y(this.art)} stroke-width=${e} stroke-linecap="round" stroke-dasharray="${o} ${i}"></circle>`}
      </svg><div class="m" style="font-size:${Math.round(t*.24)}px">${this.symbol?n`<sw-symbol name=${this.symbol} groesse=${Math.round(t*.5)}></sw-symbol>`:this.text||l}</div>`}};nt.properties={wert:{type:Number},art:{type:String},groesse:{type:Number},text:{type:String},symbol:{type:String},beschriftung:{type:String}},nt.styles=p`
    :host { display: inline-grid; place-items: center; position: relative; flex: none; }
    svg { display: block; transform: rotate(-90deg); }
    .m { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    circle.v { transition: stroke-dasharray var(--sw-zeit-ruhig) var(--sw-zeit-kurve); }
  `;d("sw-ring",nt);var at=class extends c{constructor(){super(),this.zustand="leer",this.symbol="",this.titel="",this.text="",this.aktion=""}render(){let t=this.zustand;return n`<div class="b" role=${t==="fehler"?"alert":"status"} aria-busy=${t==="laedt"?"true":"false"}>
      ${t==="laedt"?n`<span class="dreh" aria-hidden="true"></span>`:this.symbol?n`<sw-symbol name=${this.symbol} groesse="48"></sw-symbol>`:l}
      <b>${this.titel||(t==="laedt"?"Lädt …":t==="fehler"?"Das hat nicht geklappt":"Noch leer")}</b>
      ${this.text?n`<p>${this.text}</p>`:l}
      ${this.aktion&&t!=="laedt"?n`<sw-knopf art=${t==="leer"?"haupt":"normal"} @click=${()=>x(this,"sw-aktion",{zustand:t})}>${this.aktion}</sw-knopf>`:l}</div>`}};at.properties={zustand:{type:String,reflect:!0},symbol:{type:String},titel:{type:String},text:{type:String},aktion:{type:String}},at.styles=p`
    :host { display: block; }
    .b { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 28px 20px; border-radius: var(--sw-rund-karte);
      border: 1px dashed var(--sw-linie2); background: color-mix(in srgb, var(--sw-flaeche1) 60%, transparent); }
    :host([zustand="fehler"]) .b { border: 1px solid color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: color-mix(in srgb, var(--sw-schlecht) 6%, var(--sw-flaeche1)); }
    b { font: var(--sw-schrift-abschnitt); }
    p { margin: 0; font: var(--sw-schrift-text); color: var(--sw-leise); max-width: 420px; }
    .dreh { width: 34px; height: 34px; border-radius: 50%; border: 3px solid var(--sw-flaeche3); border-top-color: var(--sw-akzent); animation: d 0.9s linear infinite; }
    @keyframes d { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dreh { animation: none; } }
  `;d("sw-bereich",at);function be(r){if(!(r>0))return 1;let t=Math.pow(10,Math.floor(Math.log10(r))),e=r/t;return(e<=1?1:e<=2?2:e<=2.5?2.5:e<=5?5:10)*t}var ge=(r,t)=>r.toLocaleString("de-DE",{minimumFractionDigits:0,maximumFractionDigits:t}),ot=class extends c{constructor(){super(),this.typ="balken",this.beschriftungen=[],this.reihen=[],this.gestapelt=!1,this.einheit="",this.hoehe=200,this.dezimal=1,this.auswahl=-1,this.titel="",this._b=600}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(t=>{let e=Math.round(t[0].contentRect.width);e>0&&e!==this._b&&(this._b=e)}),this._ro.observe(this)}disconnectedCallback(){this._ro?.disconnect(),super.disconnectedCallback()}willUpdate(t){t.has("beschriftungen")&&this.auswahl>=this.beschriftungen.length&&(this.auswahl=-1)}_waehle(t){let e=this.beschriftungen.length,s=t<0||t>=e?-1:t;s!==this.auswahl&&(this.auswahl=s,x(this,"sw-auswahl",{index:s}))}_taste(t){let e=this.beschriftungen.length;if(e)if(t.key==="ArrowRight"||t.key==="ArrowLeft"){t.preventDefault();let s=t.key==="ArrowRight"?1:-1;this._waehle(this.auswahl<0?s>0?0:e-1:Math.max(0,Math.min(e-1,this.auswahl+s)))}else t.key==="Escape"&&this._waehle(-1)}render(){let t=this.beschriftungen.length,e=this.reihen||[],s=38,i=Math.max(120,this._b-s),a=this.hoehe,o=8,b=h=>e.reduce((v,k)=>v+Math.max(0,k.werte[h]??0),0),f=this.gestapelt?Math.max(0,...Array.from({length:t},(h,v)=>b(v))):Math.max(0,...e.flatMap(h=>h.werte.map(v=>v??0))),g=be(f),m=h=>o+(a-o)*(1-h/g),u=t?i/t:i,w=[];for(let h of[0,.5,1])w.push(E`<line x1="0" x2=${i} y1=${m(g*h)} y2=${m(g*h)} stroke="var(--sw-linie)" stroke-width="1"></line>`);if(this.typ==="balken"){let h=this.gestapelt?1:Math.max(1,e.length),v=Math.max(2,u*.62/h);for(let k=0;k<t;k++){let N=0;e.forEach((_,S)=>{let O=Math.max(0,_.werte[k]??0);if(!O)return;let xe=k*u+(u-v*h)/2+(this.gestapelt?0:S*v),Vt=this.gestapelt?m(N+O):m(O),$e=(this.gestapelt?m(N):m(0))-Vt;N+=this.gestapelt?O:0,w.push(E`<rect x=${xe} y=${Vt} width=${v-(this.gestapelt?0:1)} height=${Math.max(0,$e)} rx=${Math.min(4,v/3)} fill=${y(_.art)} opacity=${this.auswahl>=0&&this.auswahl!==k?.45:1}></rect>`)})}}else e.forEach((h,v)=>{let k="",N=!1;if(h.werte.forEach((_,S)=>{if(_==null){N=!1;return}k+=`${N?"L":"M"}${(S+.5)*u},${m(_)} `,N=!0}),v===0&&e.length===1&&k){let _=h.werte.map((S,O)=>S==null?null:[(O+.5)*u,m(S)]).filter(Boolean);_.length>1&&w.push(E`<path d="M${_[0][0]},${m(0)} ${_.map(S=>`L${S[0]},${S[1]}`).join(" ")} L${_[_.length-1][0]},${m(0)} Z" fill=${y(h.art)} opacity="0.14"></path>`)}w.push(E`<path d=${k} fill="none" stroke=${y(h.art)} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>`),this.auswahl>=0&&h.werte[this.auswahl]!=null&&w.push(E`<circle cx=${(this.auswahl+.5)*u} cy=${m(h.werte[this.auswahl])} r="5" fill=${y(h.art)} stroke="var(--sw-flaeche1)" stroke-width="2"></circle>`)});this.auswahl>=0&&w.push(E`<line x1=${(this.auswahl+.5)*u} x2=${(this.auswahl+.5)*u} y1=${o} y2=${a} stroke="var(--sw-text)" stroke-opacity=".35"></line>`);for(let h=0;h<t;h++)w.push(E`<rect class="f" x=${h*u} y="0" width=${u} height=${a} @click=${()=>this._waehle(h===this.auswahl?-1:h)} @pointerenter=${v=>{v.pointerType==="mouse"&&this._waehle(h)}}></rect>`);let A=Math.max(1,Math.ceil(t/7)),H=this.beschriftungen.map((h,v)=>[h,v]).filter(([,h])=>h%A===0||h===t-1),j=this.auswahl,we=s+(j+.5)*u,ve=Math.min(Math.max(we,80),this._b-80);return n`
      ${e.length>1?n`<div class="leg">${e.map(h=>n`<span><i style="background:${y(h.art)}"></i>${h.name}</span>`)}</div>`:l}
      <div class="d" tabindex="0" role="img" aria-label=${this.titel||"Diagramm"} @keydown=${this._taste} @pointerleave=${h=>{h.pointerType==="mouse"&&this._waehle(-1)}}>
        ${[0,.5,1].map(h=>n`<span class="y" style="top:${m(g*h)}px">${ge(g*h,g<10?1:0)}</span>`)}
        <svg width=${this._b} height=${a} viewBox="${-s} 0 ${this._b} ${a}">${w}</svg>
        ${j>=0?n`<div class="tip" style="left:${ve}px" role="status"><b>${this.beschriftungen[j]}</b>${e.map(h=>n`<div><i style="background:${y(h.art)}"></i>${h.name}: ${h.werte[j]==null?"–":`${ge(h.werte[j],this.dezimal)} ${this.einheit}`}</div>`)}</div>`:l}
      </div>
      <div class="x">${H.map(([h,v])=>n`<span style="left:${s+(v+.5)*u}px">${h}</span>`)}</div>`}};ot.properties={typ:{type:String},beschriftungen:{type:Array},reihen:{type:Array},gestapelt:{type:Boolean},einheit:{type:String},hoehe:{type:Number},dezimal:{type:Number},auswahl:{type:Number},titel:{type:String},_b:{state:!0}},ot.styles=[$,p`
    :host { display: block; min-width: 0; contain: inline-size; }
    .d { position: relative; outline-offset: 4px; border-radius: 8px; }
    svg { display: block; overflow: visible; }
    .y { position: absolute; left: 0; font: var(--sw-schrift-klein); color: var(--sw-leiser); transform: translateY(-50%); }
    .x { position: relative; height: 16px; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 6px; }
    .x span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .tip { position: absolute; top: 4px; transform: translateX(-50%); background: var(--sw-flaeche3); border: 1px solid var(--sw-linie2); border-radius: 10px;
      padding: 8px 10px; font: var(--sw-schrift-klein); white-space: nowrap; box-shadow: var(--sw-schatten-ebene2); pointer-events: none; z-index: 2; }
    .tip b { display: block; margin-bottom: 2px; }
    .tip i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
    .leg { display: flex; gap: 14px; flex-wrap: wrap; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-bottom: 8px; }
    .leg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }
    rect.f { fill: transparent; cursor: pointer; }
  `];d("sw-diagramm",ot);var He='button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';function Oe(r){let t=[],e=s=>{let i=s instanceof HTMLSlotElement?s.assignedElements({flatten:!0}):Array.from(s.children);for(let a of i){let o=a;o.matches?.(He)&&!o.hasAttribute("inert")&&o.offsetParent!==null&&t.push(o),o.shadowRoot&&e(o.shadowRoot),e(o)}};return e(r),[...new Set(t)]}var lt=class extends c{constructor(){super();this._vorher=null;this._mq=window.matchMedia("(max-width: 640px)");this._mqH=()=>{this._schmal=this._mq.matches};this._start=-1;this._taste=e=>{if(!this.offen)return;if(e.key==="Escape"){e.stopPropagation(),e.preventDefault(),this.schliessen();return}if(e.key!=="Tab")return;let s=Oe(this.renderRoot);if(!s.length)return;let i=document.activeElement;for(;i&&i.shadowRoot?.activeElement;)i=i.shadowRoot.activeElement;let a=s.indexOf(i);e.preventDefault(),s[(a+(e.shiftKey?-1:1)+s.length)%s.length].focus()};this.offen=!1,this.titel="",this.unten=!1,this.breite=470,this._schmal=!1,this._zug=0}connectedCallback(){super.connectedCallback(),this._mq.addEventListener("change",this._mqH),this._mqH(),document.addEventListener("keydown",this._taste,!0)}disconnectedCallback(){this._mq.removeEventListener("change",this._mqH),document.removeEventListener("keydown",this._taste,!0),super.disconnectedCallback()}updated(e){if(e.has("offen"))if(this.offen){let s=document.activeElement;for(;s&&s.shadowRoot?.activeElement;)s=s.shadowRoot.activeElement;this._vorher=s||null,requestAnimationFrame(()=>this.renderRoot.querySelector(".b")?.focus({preventScroll:!0}))}else e.get("offen")===!0&&(this._zug=0,this._vorher?.focus?.())}schliessen(){this.offen&&(this.offen=!1,x(this,"sw-schliessen"))}_ab(e){this._start=e.clientY,e.target.setPointerCapture?.(e.pointerId)}_zieh(e){this._start>=0&&(this._zug=Math.max(0,e.clientY-this._start))}_los(){this._start<0||(this._start=-1,this._zug>80?this.schliessen():this._zug=0)}render(){let e=this.unten||this._schmal;return n`<div class="hg" @click=${()=>this.schliessen()}></div>
      <div class="b ${e?"unten":"seite"}" tabindex="-1" role="dialog" aria-modal="true" aria-label=${this.titel||"Blatt"} style="--breite:${this.breite}px;--zug:${this._zug}px">
        ${e?n`<div class="griff" aria-hidden="true" @pointerdown=${this._ab} @pointermove=${this._zieh} @pointerup=${this._los} @pointercancel=${this._los}></div>`:l}
        <div class="k"><slot name="symbol"></slot><b>${this.titel}</b><button class="x" aria-label="Schließen" @click=${()=>this.schliessen()}>✕</button></div>
        <div class="i"><slot></slot></div><div class="f"><slot name="fuss"></slot></div></div>`}};lt.properties={offen:{type:Boolean,reflect:!0},titel:{type:String},unten:{type:Boolean,reflect:!0},breite:{type:Number},_schmal:{state:!0},_zug:{state:!0}},lt.styles=[$,p`
    :host { position: fixed; inset: 0; z-index: 50; pointer-events: none; visibility: hidden; transition: visibility 0s linear var(--sw-zeit-normal); }
    :host([offen]) { pointer-events: auto; visibility: visible; transition: none; }
    .hg { position: absolute; inset: 0; background: rgba(0,0,0,.55); opacity: 0; transition: opacity var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    :host([offen]) .hg { opacity: 1; }
    .b { position: absolute; display: flex; flex-direction: column; background: var(--sw-flaeche1); color: var(--sw-text); box-shadow: var(--sw-schatten-ebene2);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve); font: var(--sw-schrift-text); }
    .b.seite { top: 0; right: 0; bottom: 0; width: min(var(--breite), 100vw); border-left: 1px solid var(--sw-linie2); transform: translateX(100%); }
    .b.unten { left: 0; right: 0; bottom: 0; max-height: 88vh; border-radius: 26px 26px 0 0; border-top: 1px solid var(--sw-linie2); transform: translateY(100%); }
    :host([offen]) .b.seite { transform: translateX(0); }
    :host([offen]) .b.unten { transform: translateY(var(--zug, 0px)); }
    .griff { width: 40px; height: 5px; border-radius: 3px; background: var(--sw-linie2); margin: 10px auto 2px; flex: none; touch-action: none; cursor: grab; }
    .k { display: flex; align-items: center; gap: 10px; padding: 16px 18px 12px; }
    .k b { flex: 1; font: var(--sw-schrift-abschnitt); }
    .x { width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--sw-linie2); background: none; color: var(--sw-text); font-size: 18px; cursor: pointer; }
    .i { flex: 1; overflow: auto; padding: 0 18px 18px; overscroll-behavior: contain; }
    .f:empty { display: none; }
    .b:focus { outline: none; }
  `];d("sw-blatt",lt);var ht=class extends c{constructor(){super(),this.anzahl=0,this.laeuft=!1}render(){let t=this.anzahl;return n`<div class="l" role="region" aria-label="Ungespeicherte Änderungen"><i></i><span>${t===1?"1 Änderung":`${t} Änderungen`}<span class="lang"> nicht gespeichert</span></span>
      <sw-knopf art="leise" klein @click=${()=>x(this,"sw-verwerfen")}>Verwerfen</sw-knopf>
      <sw-knopf art="haupt" klein ?gesperrt=${this.laeuft} @click=${()=>x(this,"sw-speichern")}>${this.laeuft?"Speichert …":"Speichern"}</sw-knopf></div>`}};ht.properties={anzahl:{type:Number,reflect:!0},laeuft:{type:Boolean}},ht.styles=p`
    :host { display: block; }
    :host([anzahl="0"]), :host(:not([anzahl])) { display: none; }
    .l { display: flex; align-items: center; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); font: var(--sw-schrift-text); font-weight: 600; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--sw-sonne); flex: none; }
    span { flex: 1; }
    .lang { flex: none; }
    @media (max-width: 640px) { .lang { display: none; } }
  `;d("sw-speichern-leiste",ht);var ct=class extends c{constructor(){super();this._t=0;this._text="",this._art="gut",this._rg=null,this._sichtbar=!1}zeige(e,s={}){this._text=e,this._art=s.art||"gut",this._rg=s.rueckgaengig||null,this._sichtbar=!0,clearTimeout(this._t),this._t=window.setTimeout(()=>{this._sichtbar=!1},s.dauer??4e3)}_zurueck(){let e=this._rg;this._sichtbar=!1,clearTimeout(this._t),e?.()}render(){let e=this._art==="schlecht"?"!":this._art==="info"?"i":"✓";return n`<div class="r ${this._sichtbar?"an":""}" role="status" aria-live="polite" ?inert=${!this._sichtbar}>
      <b class="z" style="color:var(--sw-${this._art==="info"?"info":this._art})">${e}</b><span>${this._text}</span>
      ${this._rg?n`<button @click=${this._zurueck}>Rückgängig</button>`:l}</div>`}};ct.properties={_text:{state:!0},_art:{state:!0},_rg:{state:!0},_sichtbar:{state:!0}},ct.styles=[$,p`
    :host { position: fixed; left: 0; right: 0; bottom: 16px; display: flex; justify-content: center; z-index: 60; pointer-events: none; }
    @media (min-width: 900px) { :host { justify-content: flex-end; right: 20px; bottom: 20px; } }
    .r { display: flex; align-items: center; gap: 12px; min-width: 240px; max-width: min(92vw, 420px); padding: 10px 12px 10px 14px; border-radius: 14px;
      background: var(--sw-flaeche3); border: 1px solid var(--sw-linie2); box-shadow: var(--sw-schatten-ebene2); font: var(--sw-schrift-text); font-weight: 600;
      color: var(--sw-text); transform: translateY(20px); opacity: 0; transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), opacity var(--sw-zeit-normal); pointer-events: auto; }
    .r.an { transform: none; opacity: 1; }
    .z { font-weight: 800; }
    span { flex: 1; }
    button { border: 0; background: none; color: var(--sw-akzent); font: inherit; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
  `];d("sw-rueckmeldung",ct);function qt(r,t={},e=null){let s=e?.closest?.("sw-wurzel")||document.querySelector("sw-wurzel")||document.body,i=s.querySelector(":scope > sw-rueckmeldung");return i||(i=document.createElement("sw-rueckmeldung"),s.append(i)),i.zeige(r,t),i}var kt=class extends c{render(){let t=n`<svg slot="verlauf" height="30" viewBox="0 0 200 30" width="100%" preserveAspectRatio="none"><path d="M0 28 C30 27 50 22 70 16 S110 4 130 6 160 14 200 20" fill="none" stroke="var(--sw-sonne)" stroke-width="2.5"/></svg>`;return n`
      <sw-etikett>Kennzahl – vier Zustände</sw-etikett>
      <div class="g4">
        <div><sw-kennzahl titel="Solar jetzt" symbol="pvRoof" wert="3,2" einheit="kW" art="sonne">${t}</sw-kennzahl><div class="cap">normal</div></div>
        <div><sw-kennzahl titel="Haus" zustand="laedt"></sw-kennzahl><div class="cap">lädt</div></div>
        <div><sw-kennzahl titel="Akku" symbol="battery" zustand="fehler" hinweis="Sensor seit 14 min ohne Wert" aktion="Sensor prüfen"></sw-kennzahl><div class="cap">Fehler</div></div>
        <div><sw-kennzahl titel="E-Auto" symbol="car" zustand="leer" hinweis="Noch kein Auto verbunden." aktion="In 1 Minute einrichten"></sw-kennzahl><div class="cap">leer</div></div>
      </div>
      <sw-etikett>Knöpfe</sw-etikett>
      <div class="r"><sw-knopf art="haupt">Speichern</sw-knopf><sw-knopf>Abbrechen</sw-knopf><sw-knopf art="leise">Mehr</sw-knopf><sw-knopf art="gefahr">Löschen</sw-knopf><sw-knopf gesperrt>Gesperrt</sw-knopf><sw-knopf symbol="tune">Einstellungen</sw-knopf><sw-knopf klein>Erinnern</sw-knopf></div>
      <sw-etikett>Umschalter · Schalter</sw-etikett>
      <div class="r"><sw-umschalter beschriftung="Zeitraum" wert="monat" .optionen=${[{wert:"tag",text:"Tag"},{wert:"woche",text:"Woche"},{wert:"monat",text:"Monat"},{wert:"jahr",text:"Jahr"}]}></sw-umschalter>
        <sw-schalter an beschriftung="An"></sw-schalter><sw-schalter beschriftung="Aus"></sw-schalter><sw-schalter gesperrt beschriftung="Gesperrt"></sw-schalter></div>
      <sw-etikett>Status-Chips</sw-etikett>
      <div class="r"><sw-chip art="gut" punkt>Läuft</sw-chip><sw-chip art="sonne" punkt>Wartet</sw-chip><sw-chip art="schlecht" punkt>Fehler</sw-chip><sw-chip art="info" punkt>Info</sw-chip><sw-chip punkt>Aus</sw-chip><sw-chip art="akzent">Ziel ✓</sw-chip><sw-chip art="warnung">2 Hinweise</sw-chip></div>
      <sw-etikett>Symbole</sw-etikett>
      <div class="r">${["house","pvRoof","battery","grid","car","washer","thermostat","windowOpen","flow","weather","bell","tune"].map(e=>n`<sw-symbol name=${e} groesse="36"></sw-symbol>`)}</div>`}};kt.styles=p`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--sw-abstand-4); }
    sw-etikett { margin: var(--sw-abstand-6) 0 var(--sw-abstand-3); }
    sw-etikett:first-child { margin-top: 0; }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); align-items: center; }
    .cap { font: var(--sw-schrift-klein); color: var(--sw-leiser); margin-top: var(--sw-abstand-2); }
  `;d("sw-bausteine-tafel",kt);var Ue=Array.from({length:19},(r,t)=>`${t+1}.`),De=[4.1,3.2,9.8,5.1,3.6,10.2,7.5,8.1,6.9,7.4,5,8.8,9.3,7.9,6.1,5.4,4.2,6.6,9.8],je=[1.2,.8,1.6,.9,.7,1.9,1.3,1.8,.9,1.1,1.6,1.2,1.9,1.5,.9,.8,.7,1.3,1.6],We=[2.1,2.9,3.6,3,2.2,3.9,2.5,3.8,1.9,2.3,1.4,2.6,2.9,2.2,3.1,4.4,3.3,2.1,.4],_t=class extends c{render(){return n`
      <div class="g">
        <div class="k"><sw-etikett>Verbrauch je Tag – woher</sw-etikett>
          <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" titel="Verbrauch je Tag" auswahl="18" .beschriftungen=${Ue}
            .reihen=${[{name:"Sonne",art:"sonne",werte:De},{name:"Akku",art:"gut",werte:je},{name:"Netz",art:"schlecht",werte:We}]}></sw-diagramm></div>
        <div class="k"><sw-etikett>Haus heute</sw-etikett>
          <sw-diagramm typ="linie" einheit="kW" hoehe="190" titel="Hausverbrauch" .beschriftungen=${["6","8","10","12","14","16","18","20","22"]}
            .reihen=${[{name:"Haus",art:"info",werte:[.4,.9,.7,1.3,.8,.6,1.9,1.2,null]}]}></sw-diagramm></div>
      </div>
      <div class="g3">
        <sw-liste titel="Läuft gerade">
          <sw-zeile symbol="washer" titel="Waschmaschine" unter="läuft · 38 min · 92 % Sonne" oeffnen><sw-chip slot="ende" art="gut" punkt>Läuft</sw-chip></sw-zeile>
          <sw-zeile symbol="dishwasher" titel="Spülmaschine" unter="bereit · beste Zeit 11–14 Uhr"><sw-knopf slot="ende" klein>Erinnern</sw-knopf></sw-zeile>
          <sw-zeile symbol="heatpump" titel="Wärmepumpe" unter="Warmwasser" wert="1,1 kW"></sw-zeile>
        </sw-liste>
        <div class="k"><sw-etikett>Ringe</sw-etikett><div class="r">
          <sw-ring wert="71" text="71" groesse="96" beschriftung="Autarkie 71 %"></sw-ring>
          <sw-ring wert="76" art="gut" symbol="battery" groesse="96" beschriftung="Akku 76 %"></sw-ring>
          <sw-ring wert="38" art="sonne" text="38" groesse="64" beschriftung="Prognose 38 %"></sw-ring></div></div>
        <sw-bereich zustand="leer" symbol="car" titel="Noch kein Auto verbunden" text="Wallbox und Fahrzeug in einer Minute einrichten." aktion="Auto verbinden"></sw-bereich>
      </div>
      <div class="g3">
        <sw-bereich zustand="laedt" titel="Lädt Verlauf …"></sw-bereich>
        <sw-bereich zustand="fehler" titel="Daten nicht erreichbar" text="Home Assistant hat nicht geantwortet." aktion="Nochmal versuchen"></sw-bereich>
        <div></div>
      </div>`}};_t.styles=p`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g { display: grid; grid-template-columns: 1.6fr 1fr; gap: var(--sw-abstand-4); }
    .k { min-width: 0; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 16px 18px; }
    sw-etikett { margin-bottom: var(--sw-abstand-3); }
    .r { display: flex; gap: var(--sw-abstand-6); align-items: center; }
    .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sw-abstand-4); margin-top: var(--sw-abstand-4); }
  `;d("sw-bausteine-tafel2",_t);var Be={stufe:"N1.4",tokensCss:vt,tokenNamen:pe,rueckmeldung:qt};globalThis.swNext2=Be;})();
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/lit-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directive.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directives/unsafe-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
