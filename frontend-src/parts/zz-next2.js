/* next2 – neue Oberfläche (Lit + TypeScript). Automatisch aus frontend-next2/ erzeugt (esbuild). Nicht von Hand ändern. */
"use strict";(()=>{var Ue=globalThis,Be=Ue.ShadowRoot&&(Ue.ShadyCSS===void 0||Ue.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,it=Symbol(),Ct=new WeakMap,ae=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==it)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(Be&&e===void 0){let s=t!==void 0&&t.length===1;s&&(e=Ct.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),s&&Ct.set(t,e))}return e}toString(){return this.cssText}},We=i=>new ae(typeof i=="string"?i:i+"",void 0,it),p=(i,...e)=>{let t=i.length===1?i[0]:e.reduce((s,r,a)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+i[a+1],i[0]);return new ae(t,i,it)},Lt=(i,e)=>{if(Be)i.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let s=document.createElement("style"),r=Ue.litNonce;r!==void 0&&s.setAttribute("nonce",r),s.textContent=t.cssText,i.appendChild(s)}},rt=Be?i=>i:i=>i instanceof CSSStyleSheet?(e=>{let t="";for(let s of e.cssRules)t+=s.cssText;return We(t)})(i):i;var{is:us,defineProperty:fs,getOwnPropertyDescriptor:ms,getOwnPropertyNames:gs,getOwnPropertySymbols:bs,getPrototypeOf:ws}=Object,je=globalThis,Tt=je.trustedTypes,xs=Tt?Tt.emptyScript:"",vs=je.reactiveElementPolyfillSupport,oe=(i,e)=>i,nt={toAttribute(i,e){switch(e){case Boolean:i=i?xs:null;break;case Object:case Array:i=i==null?i:JSON.stringify(i)}return i},fromAttribute(i,e){let t=i;switch(e){case Boolean:t=i!==null;break;case Number:t=i===null?null:Number(i);break;case Object:case Array:try{t=JSON.parse(i)}catch{t=null}}return t}},Ht=(i,e)=>!us(i,e),Nt={attribute:!0,type:String,converter:nt,reflect:!1,useDefault:!1,hasChanged:Ht};Symbol.metadata??=Symbol("metadata"),je.litPropertyMetadata??=new WeakMap;var D=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Nt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let s=Symbol(),r=this.getPropertyDescriptor(e,s,t);r!==void 0&&fs(this.prototype,e,r)}}static getPropertyDescriptor(e,t,s){let{get:r,set:a}=ms(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:r,set(o){let h=r?.call(this);a?.call(this,o),this.requestUpdate(e,h,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Nt}static _$Ei(){if(this.hasOwnProperty(oe("elementProperties")))return;let e=ws(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(oe("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(oe("properties"))){let t=this.properties,s=[...gs(t),...bs(t)];for(let r of s)this.createProperty(r,t[r])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[s,r]of t)this.elementProperties.set(s,r)}this._$Eh=new Map;for(let[t,s]of this.elementProperties){let r=this._$Eu(t,s);r!==void 0&&this._$Eh.set(r,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let s=new Set(e.flat(1/0).reverse());for(let r of s)t.unshift(rt(r))}else e!==void 0&&t.push(rt(e));return t}static _$Eu(e,t){let s=t.attribute;return s===!1?void 0:typeof s=="string"?s:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let s of t.keys())this.hasOwnProperty(s)&&(e.set(s,this[s]),delete this[s]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Lt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,s){this._$AK(e,s)}_$ET(e,t){let s=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,s);if(r!==void 0&&s.reflect===!0){let a=(s.converter?.toAttribute!==void 0?s.converter:nt).toAttribute(t,s.type);this._$Em=e,a==null?this.removeAttribute(r):this.setAttribute(r,a),this._$Em=null}}_$AK(e,t){let s=this.constructor,r=s._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let a=s.getPropertyOptions(r),o=typeof a.converter=="function"?{fromAttribute:a.converter}:a.converter?.fromAttribute!==void 0?a.converter:nt;this._$Em=r;let h=o.fromAttribute(t,a.type);this[r]=h??this._$Ej?.get(r)??h,this._$Em=null}}requestUpdate(e,t,s,r=!1,a){if(e!==void 0){let o=this.constructor;if(r===!1&&(a=this[e]),s??=o.getPropertyOptions(e),!((s.hasChanged??Ht)(a,t)||s.useDefault&&s.reflect&&a===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,s))))return;this.C(e,t,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:s,reflect:r,wrapped:a},o){s&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),a!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||s||(t=void 0),this._$AL.set(e,t)),r===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,a]of this._$Ep)this[r]=a;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[r,a]of s){let{wrapped:o}=a,h=this[r];o!==!0||this._$AL.has(r)||h===void 0||this.C(r,void 0,a,h)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(t)):this._$EM()}catch(s){throw e=!1,this._$EM(),s}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};D.elementStyles=[],D.shadowRootOptions={mode:"open"},D[oe("elementProperties")]=new Map,D[oe("finalized")]=new Map,vs?.({ReactiveElement:D}),(je.reactiveElementVersions??=[]).push("2.1.2");var ct=globalThis,Pt=i=>i,Ie=ct.trustedTypes,Dt=Ie?Ie.createPolicy("lit-html",{createHTML:i=>i}):void 0,It="$lit$",B=`lit$${Math.random().toFixed(9).slice(2)}$`,qt="?"+B,ks=`<${qt}>`,K=document,he=()=>K.createComment(""),de=i=>i===null||typeof i!="object"&&typeof i!="function",ut=Array.isArray,ys=i=>ut(i)||typeof i?.[Symbol.iterator]=="function",at=`[ 	
\f\r]`,le=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Ot=/-->/g,Ut=/>/g,q=RegExp(`>|${at}(?:([^\\s"'>=/]+)(${at}*=${at}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Bt=/'/g,Wt=/"/g,Ft=/^(?:script|style|textarea|title)$/i,ft=i=>(e,...t)=>({_$litType$:i,strings:e,values:t}),n=ft(1),H=ft(2),Gs=ft(3),O=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),jt=new WeakMap,F=K.createTreeWalker(K,129);function Kt(i,e){if(!ut(i)||!i.hasOwnProperty("raw"))throw Error("invalid template strings array");return Dt!==void 0?Dt.createHTML(e):e}var $s=(i,e)=>{let t=i.length-1,s=[],r,a=e===2?"<svg>":e===3?"<math>":"",o=le;for(let h=0;h<t;h++){let u=i[h],b,w,g=-1,v=0;for(;v<u.length&&(o.lastIndex=v,w=o.exec(u),w!==null);)v=o.lastIndex,o===le?w[1]==="!--"?o=Ot:w[1]!==void 0?o=Ut:w[2]!==void 0?(Ft.test(w[2])&&(r=RegExp("</"+w[2],"g")),o=q):w[3]!==void 0&&(o=q):o===q?w[0]===">"?(o=r??le,g=-1):w[1]===void 0?g=-2:(g=o.lastIndex-w[2].length,b=w[1],o=w[3]===void 0?q:w[3]==='"'?Wt:Bt):o===Wt||o===Bt?o=q:o===Ot||o===Ut?o=le:(o=q,r=void 0);let S=o===q&&i[h+1].startsWith("/>")?" ":"";a+=o===le?u+ks:g>=0?(s.push(b),u.slice(0,g)+It+u.slice(g)+B+S):u+B+(g===-2?h:S)}return[Kt(i,a+(i[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]},pe=class i{constructor({strings:e,_$litType$:t},s){let r;this.parts=[];let a=0,o=0,h=e.length-1,u=this.parts,[b,w]=$s(e,t);if(this.el=i.createElement(b,s),F.currentNode=this.el.content,t===2||t===3){let g=this.el.content.firstChild;g.replaceWith(...g.childNodes)}for(;(r=F.nextNode())!==null&&u.length<h;){if(r.nodeType===1){if(r.hasAttributes())for(let g of r.getAttributeNames())if(g.endsWith(It)){let v=w[o++],S=r.getAttribute(g).split(B),T=/([.?@])?(.*)/.exec(v);u.push({type:1,index:a,name:T[2],strings:S,ctor:T[1]==="."?lt:T[1]==="?"?ht:T[1]==="@"?dt:Y}),r.removeAttribute(g)}else g.startsWith(B)&&(u.push({type:6,index:a}),r.removeAttribute(g));if(Ft.test(r.tagName)){let g=r.textContent.split(B),v=g.length-1;if(v>0){r.textContent=Ie?Ie.emptyScript:"";for(let S=0;S<v;S++)r.append(g[S],he()),F.nextNode(),u.push({type:2,index:++a});r.append(g[v],he())}}}else if(r.nodeType===8)if(r.data===qt)u.push({type:2,index:a});else{let g=-1;for(;(g=r.data.indexOf(B,g+1))!==-1;)u.push({type:7,index:a}),g+=B.length-1}a++}}static createElement(e,t){let s=K.createElement("template");return s.innerHTML=e,s}};function X(i,e,t=i,s){if(e===O)return e;let r=s!==void 0?t._$Co?.[s]:t._$Cl,a=de(e)?void 0:e._$litDirective$;return r?.constructor!==a&&(r?._$AO?.(!1),a===void 0?r=void 0:(r=new a(i),r._$AT(i,t,s)),s!==void 0?(t._$Co??=[])[s]=r:t._$Cl=r),r!==void 0&&(e=X(i,r._$AS(i,e.values),r,s)),e}var ot=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:s}=this._$AD,r=(e?.creationScope??K).importNode(t,!0);F.currentNode=r;let a=F.nextNode(),o=0,h=0,u=s[0];for(;u!==void 0;){if(o===u.index){let b;u.type===2?b=new ce(a,a.nextSibling,this,e):u.type===1?b=new u.ctor(a,u.name,u.strings,this,e):u.type===6&&(b=new pt(a,this,e)),this._$AV.push(b),u=s[++h]}o!==u?.index&&(a=F.nextNode(),o++)}return F.currentNode=K,r}p(e){let t=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(e,s,t),t+=s.strings.length-2):s._$AI(e[t])),t++}},ce=class i{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,s,r){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=s,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=X(this,e,t),de(e)?e===l||e==null||e===""?(this._$AH!==l&&this._$AR(),this._$AH=l):e!==this._$AH&&e!==O&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):ys(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==l&&de(this._$AH)?this._$AA.nextSibling.data=e:this.T(K.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:s}=e,r=typeof s=="number"?this._$AC(e):(s.el===void 0&&(s.el=pe.createElement(Kt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===r)this._$AH.p(t);else{let a=new ot(r,this),o=a.u(this.options);a.p(t),this.T(o),this._$AH=a}}_$AC(e){let t=jt.get(e.strings);return t===void 0&&jt.set(e.strings,t=new pe(e)),t}k(e){ut(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,s,r=0;for(let a of e)r===t.length?t.push(s=new i(this.O(he()),this.O(he()),this,this.options)):s=t[r],s._$AI(a),r++;r<t.length&&(this._$AR(s&&s._$AB.nextSibling,r),t.length=r)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let s=Pt(e).nextSibling;Pt(e).remove(),e=s}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},Y=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,s,r,a){this.type=1,this._$AH=l,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=a,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=l}_$AI(e,t=this,s,r){let a=this.strings,o=!1;if(a===void 0)e=X(this,e,t,0),o=!de(e)||e!==this._$AH&&e!==O,o&&(this._$AH=e);else{let h=e,u,b;for(e=a[0],u=0;u<a.length-1;u++)b=X(this,h[s+u],t,u),b===O&&(b=this._$AH[u]),o||=!de(b)||b!==this._$AH[u],b===l?e=l:e!==l&&(e+=(b??"")+a[u+1]),this._$AH[u]=b}o&&!r&&this.j(e)}j(e){e===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},lt=class extends Y{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===l?void 0:e}},ht=class extends Y{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==l)}},dt=class extends Y{constructor(e,t,s,r,a){super(e,t,s,r,a),this.type=5}_$AI(e,t=this){if((e=X(this,e,t,0)??l)===O)return;let s=this._$AH,r=e===l&&s!==l||e.capture!==s.capture||e.once!==s.once||e.passive!==s.passive,a=e!==l&&(s===l||r);r&&this.element.removeEventListener(this.name,this,s),a&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},pt=class{constructor(e,t,s){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(e){X(this,e)}};var _s=ct.litHtmlPolyfillSupport;_s?.(pe,ce),(ct.litHtmlVersions??=[]).push("3.3.3");var Vt=(i,e,t)=>{let s=t?.renderBefore??e,r=s._$litPart$;if(r===void 0){let a=t?.renderBefore??null;s._$litPart$=r=new ce(e.insertBefore(he(),a),a,void 0,t??{})}return r._$AI(i),r};var mt=globalThis,d=class extends D{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Vt(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return O}};d._$litElement$=!0,d.finalized=!0,mt.litElementHydrateSupport?.({LitElement:d});var zs=mt.litElementPolyfillSupport;zs?.({LitElement:d});(mt.litElementVersions??=[]).push("4.2.2");function c(i,e){customElements.get(i)||customElements.define(i,e)}var ue=class extends d{constructor(){super(),this.version=""}render(){return n`<b>next2</b><span>Werkzeug bereit${this.version?n` · ${this.version}`:""}</span>`}};ue.properties={version:{type:String}},ue.styles=p`
    :host { display: inline-flex; align-items: center; gap: 8px; font: 600 13px/1.2 Roboto, Arial, sans-serif; color: var(--primary-text-color, #e8eef7); }
    b { color: #2dd4bf; }
  `;c("sw-hallo",ue);var qe={dunkel:{grund:"#0b0f15",flaeche1:"#121821",flaeche2:"#18202b",flaeche3:"#202a37",linie:"rgba(255,255,255,.07)",linie2:"rgba(255,255,255,.12)",text:"#e8eef7",leise:"#8b98ab",leiser:"#5d6a7d"},hell:{grund:"#eef2f7",flaeche1:"#ffffff",flaeche2:"#f3f6fa",flaeche3:"#e3e8ef",linie:"rgba(15,23,42,.08)",linie2:"rgba(15,23,42,.14)",text:"#0f172a",leise:"#5b6b80",leiser:"#94a3b8"}},Fe={dunkel:{akzent:"#2dd4bf","auf-akzent":"#042f2a",sonne:"#fbbf24",gut:"#34d399",schlecht:"#f87171",info:"#60a5fa",warnung:"#fb923c"},hell:{akzent:"#0d9488","auf-akzent":"#ffffff",sonne:"#b45309",gut:"#047857",schlecht:"#dc2626",info:"#2563eb",warnung:"#c2410c"}},gt={st:"#6f97e8",gr:"#60a5fa",fh:"#fb923c",ww:"#f87171",en:"#facc15",gs:"#fbbf24",lu:"#67e8f9",rb:"#c4b5fd",wp:"#ef4444",ev:"#60a5fa",wx:"#38bdf8",ga:"#4ade80",sf:"#f43f5e",pl:"#06b6d4",bt:"#a78bfa",dt:"#e879f9",wa:"#94a3b8",sp:"#fde047",mu:"#84cc16",li:"#fde68a",ef:"#2dd4bf",ab:"#34d399",sr:"#c084fc",mk:"#f472b6"},Ke={familie:'Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif',anzeige:"700 40px/1.1",titel:"700 24px/1.2",abschnitt:"600 17px/1.3",text:"500 14px/1.45",klein:"500 12px/1.4",etikett:"700 10.5px/1.3"},bt={1:"4px",2:"8px",3:"12px",4:"16px",6:"24px",8:"32px",12:"48px"},wt={chip:"999px",knopf:"12px",karte:"18px",flaeche:"22px"},Gt={dunkel:{ebene1:"0 4px 14px rgba(0,0,0,.25)",ebene2:"0 12px 30px rgba(0,0,0,.5)"},hell:{ebene1:"0 2px 8px rgba(15,23,42,.06)",ebene2:"0 12px 30px rgba(15,23,42,.14)"}},xt={schnell:"120ms",normal:"220ms",ruhig:"600ms",kurve:"cubic-bezier(.2,.8,.2,1)"},vt=(i,e)=>`--sw-${i}: var(--sw-thema-${i}, ${e});`,P=(i,e="")=>Object.entries(i).map(([t,s])=>vt(e+t,s)).join(`
  `),Es=Object.entries(Ke).filter(([i])=>i!=="familie").map(([i,e])=>vt(`schrift-${i}`,`${e} var(--sw-schrift-familie)`)).join(`
  `),Ve=`
:host {
  ${P(qe.dunkel)}
  ${P(Fe.dunkel)}
  ${P(gt,"modul-")}
  ${vt("schrift-familie",Ke.familie)}
  ${Es}
  ${P(bt,"abstand-")}
  ${P(wt,"rund-")}
  ${P(Gt.dunkel,"schatten-")}
  ${P(xt,"zeit-")}
  color-scheme: dark;
}
:host([hell]) {
  ${P(qe.hell)}
  ${P(Fe.hell)}
  ${P(Gt.hell,"schatten-")}
  color-scheme: light;
}
@media (prefers-reduced-motion: reduce) {
  :host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }
}`,Zt=p`${We(Ve)}`,Xt=[...Ve.matchAll(/(--sw-[a-z0-9-]+):/g)].map(i=>i[1]).filter((i,e,t)=>t.indexOf(i)===e);var fe=class extends d{constructor(){super(),this.hell=!1}render(){return n`<slot></slot>`}};fe.properties={hell:{type:Boolean,reflect:!0}},fe.styles=[Zt,p`
    :host { display: block; background: var(--sw-grund); color: var(--sw-text); font: var(--sw-schrift-text); }
  `];c("sw-wurzel",fe);var Ge=class extends d{render(){let e=t=>n`<div class="feld"><i style="background:var(--sw-${t})"></i><b>${t}</b><small>--sw-${t}</small></div>`;return n`
      <div class="zwei">
        <div>
          <section><h2>Flächen und Text</h2><div class="reihe">${Object.keys(qe.dunkel).map(e)}</div></section>
          <section><h2>Bedeutung</h2><div class="reihe">${Object.keys(Fe.dunkel).map(e)}</div></section>
          <section><h2>Module</h2><div class="reihe">${Object.keys(gt).map(t=>n`<span class="modul" style="border-color:var(--sw-modul-${t})">${t}</span>`)}</div></section>
        </div>
        <div>
          <section class="schrift"><h2>Schrift</h2>${Object.keys(Ke).filter(t=>t!=="familie").map(t=>n`<div><code>${t}</code><span style="font:var(--sw-schrift-${t})${t==="etikett"?";letter-spacing:.12em;text-transform:uppercase":""}">${t==="anzeige"?"71 %":"Strom & Wärme"}</span></div>`)}</section>
          <section><h2>Abstände · Rundungen · Bewegung</h2>
            <div class="reihe" style="align-items:flex-end">${Object.keys(bt).map(t=>n`<i class="ab" style="width:var(--sw-abstand-${t});height:var(--sw-abstand-${t})"></i>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3)">${Object.keys(wt).map(t=>n`<div class="rund" style="border-radius:var(--sw-rund-${t})">${t}</div>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3);font:var(--sw-schrift-klein);color:var(--sw-leise)">${Object.entries(xt).map(([t,s])=>t==="kurve"?l:n`<span>${t} ${s}</span>`)}</div>
          </section>
        </div>
      </div>`}};Ge.styles=p`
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
    @media (max-width: 700px) { .zwei { grid-template-columns: minmax(0, 1fr); } .schrift code { width: 80px; } }
  `;c("sw-token-tafel",Ge);var Ze=class extends d{render(){return n`<slot></slot>`}};Ze.styles=p`:host { display: block; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }`;c("sw-etikett",Ze);var R=i=>i&&i!=="neutral"?`var(--sw-${i})`:"var(--sw-leise)",z=p`
  :focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
`;function x(i,e,t={}){i.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}var me=class extends d{constructor(){super(),this.art="neutral",this.punkt=!1}updated(){this.style.setProperty("--c",R(this.art))}render(){return n`${this.punkt?n`<i></i>`:""}<slot></slot>`}};me.properties={art:{type:String,reflect:!0},punkt:{type:Boolean}},me.styles=p`
    :host { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: var(--sw-rund-chip);
      font: var(--sw-schrift-klein); font-weight: 600; white-space: nowrap; color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
      background: color-mix(in srgb, var(--c) 14%, transparent); box-sizing: border-box; }
    :host([art="neutral"]), :host(:not([art])) { color: var(--sw-text); border-color: var(--sw-linie2); background: transparent; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
    :host([art="neutral"]) i, :host(:not([art])) i { background: var(--sw-leise); }
  `;c("sw-chip",me);var Yt={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Jt=i=>(...e)=>({_$litDirective$:i,values:e}),Xe=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,s){this._$Ct=e,this._$AM=t,this._$Ci=s}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var ge=class extends Xe{constructor(e){if(super(e),this.it=l,e.type!==Yt.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(e){if(e===l||e==null)return this._t=void 0,this.it=e;if(e===O)return e;if(typeof e!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(e===this.it)return this._t;this.it=e;let t=[e];return t.raw=t,this._t={_$litType$:this.constructor.resultType,strings:t,values:[]}}};ge.directiveName="unsafeHTML",ge.resultType=1;var L=Jt(ge);var kt=null;function Qt(i,e){if(!kt){let t=customElements.get("fenster-heizung-panel");if(!t)return"";kt=Object.create(t.prototype)}try{return kt._gx(i,e)||""}catch{return""}}var be=class extends d{constructor(){super(),this.name="",this.groesse=24}render(){let e=Qt(this.name,this.groesse);return e?n`${L(e)}`:n`<span style="width:${this.groesse}px;height:${this.groesse}px"></span>${l}`}};be.properties={name:{type:String},groesse:{type:Number}},be.styles=p`:host { display: inline-grid; place-items: center; flex: none; line-height: 0; } svg { display: block; }`;c("sw-symbol",be);var we=class extends d{constructor(){super(),this.art="normal",this.gesperrt=!1,this.symbol="",this.klein=!1}_klick(e){this.gesperrt&&(e.stopPropagation(),e.preventDefault())}render(){return n`<button part="knopf" ?disabled=${this.gesperrt} aria-disabled=${this.gesperrt?"true":"false"} @click=${this._klick}>${this.symbol?n`<sw-symbol name=${this.symbol} groesse=${this.klein?16:20}></sw-symbol>`:l}<slot></slot></button>`}};we.properties={art:{type:String,reflect:!0},gesperrt:{type:Boolean,reflect:!0},symbol:{type:String},klein:{type:Boolean,reflect:!0}},we.styles=[z,p`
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
  `];c("sw-knopf",we);var xe=class extends d{constructor(){super(),this.optionen=[],this.wert="",this.beschriftung=""}_setze(e){e!==this.wert&&(this.wert=e,x(this,"sw-wechsel",{wert:e}))}_taste(e){let t=this.optionen.findIndex(a=>a.wert===this.wert),s=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(!s||!this.optionen.length)return;e.preventDefault();let r=this.optionen[(t+s+this.optionen.length)%this.optionen.length];this._setze(r.wert),this.updateComplete.then(()=>this.renderRoot.querySelector('[aria-checked="true"]')?.focus())}render(){return n`<div role="radiogroup" aria-label=${this.beschriftung||"Auswahl"} @keydown=${this._taste}>${this.optionen.map(e=>n`
      <button role="radio" aria-checked=${e.wert===this.wert?"true":"false"} tabindex=${e.wert===this.wert?0:-1} @click=${()=>this._setze(e.wert)}>${e.text}</button>`)}</div>`}};xe.properties={optionen:{type:Array},wert:{type:String,reflect:!0},beschriftung:{type:String}},xe.styles=[z,p`
    :host { display: inline-flex; }
    div { display: flex; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-knopf); padding: 3px; gap: 2px; }
    button { border: 0; background: none; color: var(--sw-leise); font: var(--sw-schrift-text); font-weight: 600; padding: 6px 14px; border-radius: 9px; cursor: pointer;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    button[aria-checked="true"] { background: var(--sw-flaeche3); color: var(--sw-text); }
  `];c("sw-umschalter",xe);var ve=class extends d{constructor(){super(),this.an=!1,this.gesperrt=!1,this.beschriftung=""}_um(){this.gesperrt||(this.an=!this.an,x(this,"sw-wechsel",{an:this.an}))}render(){return n`<button role="switch" aria-checked=${this.an?"true":"false"} aria-label=${this.beschriftung||"Schalter"} ?disabled=${this.gesperrt} @click=${this._um}></button>`}};ve.properties={an:{type:Boolean,reflect:!0},gesperrt:{type:Boolean,reflect:!0},beschriftung:{type:String}},ve.styles=[z,p`
    :host { display: inline-flex; }
    button { width: 46px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; cursor: pointer; background: var(--sw-flaeche3);
      transition: background var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    button::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: var(--sw-leise);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), background var(--sw-zeit-normal); }
    :host([an]) button { background: var(--sw-akzent); }
    :host([an]) button::after { transform: translateX(18px); background: #fff; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; }
  `];c("sw-schalter",ve);var ke=class extends d{constructor(){super(),this.titel="",this.symbol="",this.wert="",this.einheit="",this.art="neutral",this.zustand="normal",this.hinweis="",this.aktion="",this.unter=""}_aktion(){x(this,"sw-aktion",{titel:this.titel,zustand:this.zustand})}_kopf(){return n`<div class="h">${this.symbol?n`<sw-symbol name=${this.symbol} groesse="26"></sw-symbol>`:l}<span>${this.titel}</span></div>`}render(){let e=this.zustand;return e==="laedt"?n`<div class="k" aria-busy="true" aria-label=${`${this.titel} lädt`}><div class="h"><span class="sk" style="width:26px;height:26px;border-radius:50%"></span><span class="sk" style="width:90px;height:12px"></span></div>
        <span class="sk" style="width:110px;height:28px;margin-top:4px"></span><span class="sk" style="width:100%;height:22px;margin-top:auto"></span></div>`:e==="fehler"?n`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="w" style="color:var(--sw-leise)">—</div>
        <div class="f">${this.hinweis||"Kein Wert"}</div>${this.aktion?n`<sw-knopf klein @click=${this._aktion}>${this.aktion}</sw-knopf>`:l}</div>`:e==="leer"?n`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="l">${this.hinweis||"Noch nicht eingerichtet."}</div>
        ${this.aktion?n`<sw-knopf art="haupt" klein @click=${this._aktion}>＋ ${this.aktion}</sw-knopf>`:l}</div>`:n`<div class="k" role="group" aria-label=${`${this.titel}: ${this.wert} ${this.einheit}`}>${this._kopf()}
      <div class="w" style="color:${this.art==="neutral"?"var(--sw-text)":R(this.art)}">${this.wert}${this.einheit?n`<small>${this.einheit}</small>`:l}</div>
      ${this.unter?n`<div class="u">${this.unter}</div>`:l}<slot name="verlauf"></slot></div>`}};ke.properties={titel:{type:String},symbol:{type:String},wert:{type:String},einheit:{type:String},art:{type:String},zustand:{type:String,reflect:!0},hinweis:{type:String},aktion:{type:String},unter:{type:String}},ke.styles=p`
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
  `;c("sw-kennzahl",ke);var ye=class extends d{constructor(){super(),this.symbol="",this.titel="",this.unter="",this.wert="",this.oeffnen=!1}_los(){this.oeffnen&&x(this,"sw-oeffnen",{titel:this.titel})}_taste(e){this.oeffnen&&(e.key==="Enter"||e.key===" ")&&(e.preventDefault(),this._los())}render(){return n`<div class="z" role=${this.oeffnen?"button":"listitem"} tabindex=${this.oeffnen?0:-1} @click=${this._los} @keydown=${this._taste}>
      ${this.symbol?n`<sw-symbol name=${this.symbol} groesse="30"></sw-symbol>`:l}
      <div class="t"><b>${this.titel}</b>${this.unter?n`<small>${this.unter}</small>`:l}</div>
      ${this.wert?n`<span class="w">${this.wert}</span>`:l}<slot name="ende"></slot>${this.oeffnen?n`<span class="p" aria-hidden="true">›</span>`:l}</div>`}};ye.properties={symbol:{type:String},titel:{type:String},unter:{type:String},wert:{type:String},oeffnen:{type:Boolean,reflect:!0}},ye.styles=[z,p`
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
  `];c("sw-zeile",ye);var $e=class extends d{constructor(){super(),this.titel=""}render(){return n`${this.titel?n`<div class="e">${this.titel}</div>`:l}<div role="list"><slot></slot></div>`}};$e.properties={titel:{type:String}},$e.styles=p`
    :host { display: block; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 12px 16px 4px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 0 4px; }
    ::slotted(sw-zeile:not(:last-child)) { border-bottom: 1px solid var(--sw-linie); }
  `;c("sw-liste",$e);var _e=class extends d{constructor(){super(),this.wert=0,this.art="akzent",this.groesse=80,this.text="",this.symbol="",this.beschriftung=""}render(){let e=this.groesse,t=Math.max(4,Math.round(e*.11)),s=(e-t)/2,r=2*Math.PI*s,a=Math.max(0,Math.min(100,Number(this.wert)||0)),o=r*a/100;return n`<svg width=${e} height=${e} viewBox="0 0 ${e} ${e}" role="img" aria-label=${this.beschriftung||`${Math.round(a)} %`}>
        ${H`<circle cx=${e/2} cy=${e/2} r=${s} fill="none" stroke="var(--sw-flaeche3)" stroke-width=${t}></circle>
        <circle class="v" cx=${e/2} cy=${e/2} r=${s} fill="none" stroke=${R(this.art)} stroke-width=${t} stroke-linecap="round" stroke-dasharray="${o} ${r}"></circle>`}
      </svg><div class="m" style="font-size:${Math.round(e*.24)}px">${this.symbol?n`<sw-symbol name=${this.symbol} groesse=${Math.round(e*.5)}></sw-symbol>`:this.text||l}</div>`}};_e.properties={wert:{type:Number},art:{type:String},groesse:{type:Number},text:{type:String},symbol:{type:String},beschriftung:{type:String}},_e.styles=p`
    :host { display: inline-grid; place-items: center; position: relative; flex: none; }
    svg { display: block; transform: rotate(-90deg); }
    .m { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    circle.v { transition: stroke-dasharray var(--sw-zeit-ruhig) var(--sw-zeit-kurve); }
  `;c("sw-ring",_e);var ze=class extends d{constructor(){super(),this.zustand="leer",this.symbol="",this.titel="",this.text="",this.aktion=""}render(){let e=this.zustand;return n`<div class="b" role=${e==="fehler"?"alert":"status"} aria-busy=${e==="laedt"?"true":"false"}>
      ${e==="laedt"?n`<span class="dreh" aria-hidden="true"></span>`:this.symbol?n`<sw-symbol name=${this.symbol} groesse="48"></sw-symbol>`:l}
      <b>${this.titel||(e==="laedt"?"Lädt …":e==="fehler"?"Das hat nicht geklappt":"Noch leer")}</b>
      ${this.text?n`<p>${this.text}</p>`:l}
      ${this.aktion&&e!=="laedt"?n`<sw-knopf art=${e==="leer"?"haupt":"normal"} @click=${()=>x(this,"sw-aktion",{zustand:e})}>${this.aktion}</sw-knopf>`:l}</div>`}};ze.properties={zustand:{type:String,reflect:!0},symbol:{type:String},titel:{type:String},text:{type:String},aktion:{type:String}},ze.styles=p`
    :host { display: block; }
    .b { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 28px 20px; border-radius: var(--sw-rund-karte);
      border: 1px dashed var(--sw-linie2); background: color-mix(in srgb, var(--sw-flaeche1) 60%, transparent); }
    :host([zustand="fehler"]) .b { border: 1px solid color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: color-mix(in srgb, var(--sw-schlecht) 6%, var(--sw-flaeche1)); }
    b { font: var(--sw-schrift-abschnitt); }
    p { margin: 0; font: var(--sw-schrift-text); color: var(--sw-leise); max-width: 420px; }
    .dreh { width: 34px; height: 34px; border-radius: 50%; border: 3px solid var(--sw-flaeche3); border-top-color: var(--sw-akzent); animation: d 0.9s linear infinite; }
    @keyframes d { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dreh { animation: none; } }
  `;c("sw-bereich",ze);function ts(i){if(!(i>0))return 1;let e=Math.pow(10,Math.floor(Math.log10(i))),t=i/e;return(t<=1?1:t<=2?2:t<=2.5?2.5:t<=5?5:10)*e}var es=(i,e)=>i.toLocaleString("de-DE",{minimumFractionDigits:0,maximumFractionDigits:e}),Ee=class extends d{constructor(){super(),this.typ="balken",this.beschriftungen=[],this.reihen=[],this.gestapelt=!1,this.einheit="",this.hoehe=200,this.dezimal=1,this.auswahl=-1,this.titel="",this._b=600}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(e=>{let t=Math.round(e[0].contentRect.width);t>0&&t!==this._b&&(this._b=t)}),this._ro.observe(this)}disconnectedCallback(){this._ro?.disconnect(),super.disconnectedCallback()}willUpdate(e){e.has("beschriftungen")&&this.auswahl>=this.beschriftungen.length&&(this.auswahl=-1)}_waehle(e){let t=this.beschriftungen.length,s=e<0||e>=t?-1:e;s!==this.auswahl&&(this.auswahl=s,x(this,"sw-auswahl",{index:s}))}_taste(e){let t=this.beschriftungen.length;if(t)if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();let s=e.key==="ArrowRight"?1:-1;this._waehle(this.auswahl<0?s>0?0:t-1:Math.max(0,Math.min(t-1,this.auswahl+s)))}else e.key==="Escape"&&this._waehle(-1)}render(){let e=this.beschriftungen.length,t=this.reihen||[],s=38,r=Math.max(120,this._b-s),a=this.hoehe,o=8,h=f=>t.reduce((m,y)=>m+Math.max(0,y.werte[f]??0),0),u=this.gestapelt?Math.max(0,...Array.from({length:e},(f,m)=>h(m))):Math.max(0,...t.flatMap(f=>f.werte.map(m=>m??0))),b=ts(u),w=f=>o+(a-o)*(1-f/b),g=e?r/e:r,v=[];for(let f of[0,.5,1])v.push(H`<line x1="0" x2=${r} y1=${w(b*f)} y2=${w(b*f)} stroke="var(--sw-linie)" stroke-width="1"></line>`);if(this.typ==="balken"){let f=this.gestapelt?1:Math.max(1,t.length),m=Math.max(2,g*.62/f);for(let y=0;y<e;y++){let $=0;t.forEach((_,E)=>{let M=Math.max(0,_.werte[y]??0);if(!M)return;let j=y*g+(g-m*f)/2+(this.gestapelt?0:E*m),Pe=this.gestapelt?w($+M):w(M),I=(this.gestapelt?w($):w(0))-Pe;$+=this.gestapelt?M:0,v.push(H`<rect x=${j} y=${Pe} width=${m-(this.gestapelt?0:1)} height=${Math.max(0,I)} rx=${Math.min(4,m/3)} fill=${R(_.art)} opacity=${this.auswahl>=0&&this.auswahl!==y?.45:1}></rect>`)})}}else t.forEach((f,m)=>{let y="",$=!1;if(f.werte.forEach((_,E)=>{if(_==null){$=!1;return}y+=`${$?"L":"M"}${(E+.5)*g},${w(_)} `,$=!0}),m===0&&t.length===1&&y){let _=f.werte.map((E,M)=>E==null?null:[(M+.5)*g,w(E)]).filter(Boolean);_.length>1&&v.push(H`<path d="M${_[0][0]},${w(0)} ${_.map(E=>`L${E[0]},${E[1]}`).join(" ")} L${_[_.length-1][0]},${w(0)} Z" fill=${R(f.art)} opacity="0.14"></path>`)}v.push(H`<path d=${y} fill="none" stroke=${R(f.art)} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>`),this.auswahl>=0&&f.werte[this.auswahl]!=null&&v.push(H`<circle cx=${(this.auswahl+.5)*g} cy=${w(f.werte[this.auswahl])} r="5" fill=${R(f.art)} stroke="var(--sw-flaeche1)" stroke-width="2"></circle>`)});this.auswahl>=0&&v.push(H`<line x1=${(this.auswahl+.5)*g} x2=${(this.auswahl+.5)*g} y1=${o} y2=${a} stroke="var(--sw-text)" stroke-opacity=".35"></line>`);for(let f=0;f<e;f++)v.push(H`<rect class="f" x=${f*g} y="0" width=${g} height=${a} @click=${()=>this._waehle(f===this.auswahl?-1:f)} @pointerenter=${m=>{m.pointerType==="mouse"&&this._waehle(f)}}></rect>`);let S=Math.max(1,Math.ceil(e/7)),T=this.beschriftungen.map((f,m)=>[f,m]).filter(([,f])=>f%S===0||f===e-1),C=this.auswahl,ne=s+(C+.5)*g,He=Math.min(Math.max(ne,80),this._b-80);return n`
      ${t.length>1?n`<div class="leg">${t.map(f=>n`<span><i style="background:${R(f.art)}"></i>${f.name}</span>`)}</div>`:l}
      <div class="d" tabindex="0" role="img" aria-label=${this.titel||"Diagramm"} @keydown=${this._taste} @pointerleave=${f=>{f.pointerType==="mouse"&&this._waehle(-1)}}>
        ${[0,.5,1].map(f=>n`<span class="y" style="top:${w(b*f)}px">${es(b*f,b<10?1:0)}</span>`)}
        <svg width=${this._b} height=${a} viewBox="${-s} 0 ${this._b} ${a}">${v}</svg>
        ${C>=0?n`<div class="tip" style="left:${He}px" role="status"><b>${this.beschriftungen[C]}</b>${t.map(f=>n`<div><i style="background:${R(f.art)}"></i>${f.name}: ${f.werte[C]==null?"–":`${es(f.werte[C],this.dezimal)} ${this.einheit}`}</div>`)}</div>`:l}
      </div>
      <div class="x">${T.map(([f,m])=>n`<span style="left:${s+(m+.5)*g}px">${f}</span>`)}</div>`}};Ee.properties={typ:{type:String},beschriftungen:{type:Array},reihen:{type:Array},gestapelt:{type:Boolean},einheit:{type:String},hoehe:{type:Number},dezimal:{type:Number},auswahl:{type:Number},titel:{type:String},_b:{state:!0}},Ee.styles=[z,p`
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
  `];c("sw-diagramm",Ee);var As='button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';function Ss(i){let e=[],t=s=>{let r=s instanceof HTMLSlotElement?s.assignedElements({flatten:!0}):Array.from(s.children);for(let a of r){let o=a;o.matches?.(As)&&!o.hasAttribute("inert")&&o.offsetParent!==null&&e.push(o),o.shadowRoot&&t(o.shadowRoot),t(o)}};return t(i),[...new Set(e)]}var Ae=class extends d{constructor(){super();this._vorher=null;this._mq=window.matchMedia("(max-width: 640px)");this._mqH=()=>{this._schmal=this._mq.matches};this._start=-1;this._taste=t=>{if(!this.offen)return;if(t.key==="Escape"){t.stopPropagation(),t.preventDefault(),this.schliessen();return}if(t.key!=="Tab")return;let s=Ss(this.renderRoot);if(!s.length)return;let r=document.activeElement;for(;r&&r.shadowRoot?.activeElement;)r=r.shadowRoot.activeElement;let a=s.indexOf(r);t.preventDefault(),s[(a+(t.shiftKey?-1:1)+s.length)%s.length].focus()};this.offen=!1,this.titel="",this.unten=!1,this.breite=470,this._schmal=!1,this._zug=0}connectedCallback(){super.connectedCallback(),this._mq.addEventListener("change",this._mqH),this._mqH(),document.addEventListener("keydown",this._taste,!0)}disconnectedCallback(){this._mq.removeEventListener("change",this._mqH),document.removeEventListener("keydown",this._taste,!0),super.disconnectedCallback()}updated(t){if(t.has("offen"))if(this.offen){let s=document.activeElement;for(;s&&s.shadowRoot?.activeElement;)s=s.shadowRoot.activeElement;this._vorher=s||null,requestAnimationFrame(()=>this.renderRoot.querySelector(".b")?.focus({preventScroll:!0}))}else t.get("offen")===!0&&(this._zug=0,this._vorher?.focus?.())}schliessen(){this.offen&&(this.offen=!1,x(this,"sw-schliessen"))}_ab(t){this._start=t.clientY,t.target.setPointerCapture?.(t.pointerId)}_zieh(t){this._start>=0&&(this._zug=Math.max(0,t.clientY-this._start))}_los(){this._start<0||(this._start=-1,this._zug>80?this.schliessen():this._zug=0)}render(){let t=this.unten||this._schmal;return n`<div class="hg" @click=${()=>this.schliessen()}></div>
      <div class="b ${t?"unten":"seite"}" tabindex="-1" role="dialog" aria-modal="true" aria-label=${this.titel||"Blatt"} style="--breite:${this.breite}px;--zug:${this._zug}px">
        ${t?n`<div class="griff" aria-hidden="true" @pointerdown=${this._ab} @pointermove=${this._zieh} @pointerup=${this._los} @pointercancel=${this._los}></div>`:l}
        <div class="k"><slot name="symbol"></slot><b>${this.titel}</b><button class="x" aria-label="Schließen" @click=${()=>this.schliessen()}>✕</button></div>
        <div class="i"><slot></slot></div><div class="f"><slot name="fuss"></slot></div></div>`}};Ae.properties={offen:{type:Boolean,reflect:!0},titel:{type:String},unten:{type:Boolean,reflect:!0},breite:{type:Number},_schmal:{state:!0},_zug:{state:!0}},Ae.styles=[z,p`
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
  `];c("sw-blatt",Ae);var Se=class extends d{constructor(){super(),this.anzahl=0,this.laeuft=!1}render(){let e=this.anzahl;return n`<div class="l" role="region" aria-label="Ungespeicherte Änderungen"><i></i><span>${e===1?"1 Änderung":`${e} Änderungen`}<span class="lang"> nicht gespeichert</span></span>
      <sw-knopf art="leise" klein @click=${()=>x(this,"sw-verwerfen")}>Verwerfen</sw-knopf>
      <sw-knopf art="haupt" klein ?gesperrt=${this.laeuft} @click=${()=>x(this,"sw-speichern")}>${this.laeuft?"Speichert …":"Speichern"}</sw-knopf></div>`}};Se.properties={anzahl:{type:Number,reflect:!0},laeuft:{type:Boolean}},Se.styles=p`
    :host { display: block; }
    :host([anzahl="0"]), :host(:not([anzahl])) { display: none; }
    .l { display: flex; align-items: center; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); font: var(--sw-schrift-text); font-weight: 600; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--sw-sonne); flex: none; }
    span { flex: 1; }
    .lang { flex: none; }
    @media (max-width: 640px) { .lang { display: none; } }
  `;c("sw-speichern-leiste",Se);var Me=class extends d{constructor(){super();this._t=0;this._text="",this._art="gut",this._rg=null,this._sichtbar=!1}zeige(t,s={}){this._text=t,this._art=s.art||"gut",this._rg=s.rueckgaengig||null,this._sichtbar=!0,clearTimeout(this._t),this._t=window.setTimeout(()=>{this._sichtbar=!1},s.dauer??4e3)}_zurueck(){let t=this._rg;this._sichtbar=!1,clearTimeout(this._t),t?.()}render(){let t=this._art==="schlecht"?"!":this._art==="info"?"i":"✓";return n`<div class="r ${this._sichtbar?"an":""}" role="status" aria-live="polite" ?inert=${!this._sichtbar}>
      <b class="z" style="color:var(--sw-${this._art==="info"?"info":this._art})">${t}</b><span>${this._text}</span>
      ${this._rg?n`<button @click=${this._zurueck}>Rückgängig</button>`:l}</div>`}};Me.properties={_text:{state:!0},_art:{state:!0},_rg:{state:!0},_sichtbar:{state:!0}},Me.styles=[z,p`
    :host { position: fixed; left: 0; right: 0; bottom: 16px; display: flex; justify-content: center; z-index: 60; pointer-events: none; }
    @media (min-width: 900px) { :host { justify-content: flex-end; right: 20px; bottom: 20px; } }
    .r { display: flex; align-items: center; gap: 12px; min-width: 240px; max-width: min(92vw, 420px); padding: 10px 12px 10px 14px; border-radius: 14px;
      background: var(--sw-flaeche3); border: 1px solid var(--sw-linie2); box-shadow: var(--sw-schatten-ebene2); font: var(--sw-schrift-text); font-weight: 600;
      color: var(--sw-text); transform: translateY(20px); opacity: 0; transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), opacity var(--sw-zeit-normal); pointer-events: auto; }
    .r.an { transform: none; opacity: 1; }
    .z { font-weight: 800; }
    span { flex: 1; }
    button { border: 0; background: none; color: var(--sw-akzent); font: inherit; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
  `];c("sw-rueckmeldung",Me);function yt(i,e={},t=null){let s=(t instanceof ShadowRoot?t:null)||t?.closest?.("sw-wurzel")||document.querySelector("sw-wurzel")||document.body,r=s.querySelector(":scope > sw-rueckmeldung");return r||(r=document.createElement("sw-rueckmeldung"),s.append(r)),r.zeige(i,e),r}var Ye=class extends d{render(){let e=n`<svg slot="verlauf" height="30" viewBox="0 0 200 30" width="100%" preserveAspectRatio="none"><path d="M0 28 C30 27 50 22 70 16 S110 4 130 6 160 14 200 20" fill="none" stroke="var(--sw-sonne)" stroke-width="2.5"/></svg>`;return n`
      <sw-etikett>Kennzahl – vier Zustände</sw-etikett>
      <div class="g4">
        <div><sw-kennzahl titel="Solar jetzt" symbol="pvRoof" wert="3,2" einheit="kW" art="sonne">${e}</sw-kennzahl><div class="cap">normal</div></div>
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
      <div class="r">${["house","pvRoof","battery","grid","car","washer","thermostat","windowOpen","flow","weather","bell","tune"].map(t=>n`<sw-symbol name=${t} groesse="36"></sw-symbol>`)}</div>`}};Ye.styles=p`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--sw-abstand-4); }
    @media (max-width: 700px) { .g4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    sw-etikett { margin: var(--sw-abstand-6) 0 var(--sw-abstand-3); }
    sw-etikett:first-child { margin-top: 0; }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); align-items: center; }
    .cap { font: var(--sw-schrift-klein); color: var(--sw-leiser); margin-top: var(--sw-abstand-2); }
  `;c("sw-bausteine-tafel",Ye);var Ms=Array.from({length:19},(i,e)=>`${e+1}.`),Rs=[4.1,3.2,9.8,5.1,3.6,10.2,7.5,8.1,6.9,7.4,5,8.8,9.3,7.9,6.1,5.4,4.2,6.6,9.8],Cs=[1.2,.8,1.6,.9,.7,1.9,1.3,1.8,.9,1.1,1.6,1.2,1.9,1.5,.9,.8,.7,1.3,1.6],Ls=[2.1,2.9,3.6,3,2.2,3.9,2.5,3.8,1.9,2.3,1.4,2.6,2.9,2.2,3.1,4.4,3.3,2.1,.4],Je=class extends d{render(){return n`
      <div class="g">
        <div class="k"><sw-etikett>Verbrauch je Tag – woher</sw-etikett>
          <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" titel="Verbrauch je Tag" auswahl="18" .beschriftungen=${Ms}
            .reihen=${[{name:"Sonne",art:"sonne",werte:Rs},{name:"Akku",art:"gut",werte:Cs},{name:"Netz",art:"schlecht",werte:Ls}]}></sw-diagramm></div>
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
      </div>`}};Je.styles=p`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g { display: grid; grid-template-columns: 1.6fr 1fr; gap: var(--sw-abstand-4); }
    .k { min-width: 0; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 16px 18px; }
    sw-etikett { margin-bottom: var(--sw-abstand-3); }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-6); align-items: center; }
    .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sw-abstand-4); margin-top: var(--sw-abstand-4); }
    @media (max-width: 700px) { .g, .g3 { grid-template-columns: minmax(0, 1fr); } .r { flex-wrap: wrap; gap: var(--sw-abstand-4); } }
  `;c("sw-bausteine-tafel2",Je);var ss={warnung:"shield",laden:"car",abfahrt:"car",akku:"battery",sonne:"sun",preis:"price",wetter:"weather",geraet:"washer",rollladen:"shutter"},Ts={warnung:"schlecht",laden:"info",abfahrt:"info",akku:"gut",sonne:"sonne",preis:"akzent",wetter:"info",geraet:"warnung",rollladen:"leise"},W=i=>new Date(i).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}),k=i=>i?new Date(i).getTime():NaN,is=i=>i.wichtig?"var(--sw-schlecht)":`var(--sw-${Ts[i.art]||"akzent"})`,J=52,rs=[{id:"warn",name:"Warnung",symbol:"shield",arten:["warnung"]},{id:"sonne",name:"Sonne",symbol:"sun",arten:["sonne"]},{id:"akku",name:"Akku",symbol:"battery",arten:["akku"]},{id:"auto",name:"Auto",symbol:"car",arten:["laden","abfahrt"]},{id:"geraet",name:"Geräte",symbol:"washer",arten:["geraet"]},{id:"preis",name:"Strompreis",symbol:"price",arten:["preis"]},{id:"wetter",name:"Wetter",symbol:"weather",arten:["wetter"]},{id:"roll",name:"Rollläden",symbol:"shutter",arten:["rollladen"]},{id:"sonst",name:"Weiteres",symbol:"schedule",arten:[]}],Re=class extends d{constructor(){super(),this.ereignisse=[],this.tag=0,this.art="",this.jetzt=0,this.module=null,this._breite=0}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(e=>{let t=Math.round(e[0].contentRect.width);Math.abs(t-this._breite)>4&&(this._breite=t)}),this._ro.observe(this)}disconnectedCallback(){super.disconnectedCallback(),this._ro?.disconnect()}get darstellung(){return this.art==="achse"||this.art==="liste"?this.art:(this._breite||this.clientWidth)>=560?"achse":"liste"}_jetzt(){return this.jetzt||Date.now()}_tag(){let e=new Date(this._jetzt());e.setHours(0,0,0,0),e.setDate(e.getDate()+(this.tag||0));let t=e.getTime();return e.setDate(e.getDate()+1),[t,e.getTime()]}_oeffnen(e){this._darf(e)&&x(this,"sw-navigiere",{act:"hzgo",k:e.modul})}_darf(e){return!!e.modul&&(!this.module||this.module.includes(e.modul))}_zeit(e){let t=k(e.start),s=k(e.ende);return isFinite(s)&&s>t?`${W(t)}–${W(s)}`:W(t)}_laeuft(e,t){let s=k(e.start),r=k(e.ende);return!this.tag&&(isFinite(r)&&s<=t&&t<=r||/ läuft$/.test(e.titel)&&s<=t)}_vorbei(e,t){let s=k(e.start),r=k(e.ende);return!this.tag&&!/ läuft$/.test(e.titel)&&(isFinite(r)?r:s+30*6e4)<t}_unter(e,t){let s=this._laeuft(e,t);return[s&&!isFinite(k(e.ende))?"":(s?"jetzt · ":"")+this._zeit(e),e.text||""].filter(Boolean).join(" · ")}_label(e){return`${e.titel}, ${this._zeit(e)}${e.text?`, ${e.text}`:""}`}render(){let[e,t]=this._tag(),s=[...this.ereignisse||[]].filter(o=>isFinite(k(o.start))).sort((o,h)=>k(o.start)-k(h.start)),r=s.filter(o=>k(o.start)<t&&(isFinite(k(o.ende))?k(o.ende):k(o.start))>=e),a=s.filter(o=>!r.includes(o)&&k(o.start)>=t);return!r.length&&!a.length?n`<div class="leer">${this.tag?"Für morgen ist noch nichts geplant.":"Heute ist nichts Besonderes geplant."}</div>`:this.darstellung==="achse"?this._achse(r,a,e,t):this._liste(r,a)}_achse(e,t,s,r){let a=Math.max(360,this._breite||this.clientWidth||640),o=a>=700?104:40,h=a-o,u=this._jetzt(),b=6;for(let m of e)b=Math.min(b,Math.max(0,Math.floor((Math.max(k(m.start),s)-s)/36e5)));let w=s+b*36e5,g=r-w,v=m=>Math.max(0,Math.min(1,(m-w)/g))*h,S=[];for(let m of rs){let y=e.filter(_=>m.arten.includes(_.art)||m.id==="sonst"&&!rs.some(E=>E.arten.includes(_.art)));if(!y.length)continue;let $={g:m,spuren:[],teile:[]};for(let _ of y){let E=v(Math.max(k(_.start),w)),M=isFinite(k(_.ende))?v(k(_.ende)):E,j=M-E>4?M-E:0,Pe=Math.min(260,40+Math.max(_.titel.length*6.9,((_.text||"").length+12)*5.6)),I=j?E:E-7,De=Math.max(j,Pe);I+De>h&&(I=Math.max(0,h-De));let Oe=$.spuren.findIndex(cs=>cs<=I-6);Oe<0&&(Oe=$.spuren.length,$.spuren.push(0)),$.spuren[Oe]=I+De,$.teile.push({e:_,links:I,breite:De,bar:j,s:Oe})}S.push($)}let T=[],C=0;for(let m of S)T.push(C),C+=m.spuren.length*J;let ne=h>=900?2:3,He=[];for(let m=Math.ceil(b/ne)*ne;m<=24;m+=ne)He.push(m);let f=[[0,v(s+7.5*36e5)],[v(s+16.5*36e5),h]].filter(([m,y])=>y-m>2);return n`<div class="ax" role="list" aria-label="Tagesplan als Zeitachse" style="height:${C+22}px;--kopf:${o}px">
        ${S.map((m,y)=>n`<div class="zk" style="top:${T[y]}px;height:${m.spuren.length*J-8}px"><sw-symbol name=${m.g.symbol} groesse="22"></sw-symbol>${o>60?n`<span>${m.g.name}</span>`:l}</div>
          <div class="sp" style="top:${T[y]}px;height:${m.spuren.length*J-8}px"></div>`)}
        <div class="fl">
        ${f.map(([m,y])=>n`<div class="nacht" style="left:${m}px;width:${y-m}px;height:${C}px"></div>`)}
        ${S.map((m,y)=>m.teile.map(({e:$,links:_,breite:E,bar:M,s:j})=>n`<button role="listitem" class="it ${M?"":"pt"} ${this._vorbei($,u)?"alt":""}" style="--f:${is($)};--bar:${M}px;top:${T[y]+j*J}px;left:${_}px;width:${E}px"
            ?disabled=${!this._darf($)} aria-label=${this._label($)} data-id=${$.id} @click=${()=>this._oeffnen($)}>
            ${M?l:n`<i class="pin" aria-hidden="true"></i>`}<span class="tx"><b>${$.titel}</b><small>${this._unter($,u)}</small></span></button>`))}
        <div class="sk" style="top:${C}px">${He.map(m=>n`<i style="left:${v(s+m*36e5)}px"></i><span style="left:${Math.min(h-10,Math.max(10,v(s+m*36e5)))}px">${String(m%24).padStart(2,"0")}</span>`)}</div>
        ${!this.tag&&u>=w&&u<r?n`<div class="jz" style="left:${v(u)}px;height:${C+6}px"><span>${W(u)}</span></div>`:l}
        </div>
      </div>${this._danach(t)}`}_liste(e,t){let s=this._jetzt(),r=[...e,...t],a=this.tag?-1:r.findIndex(h=>!this._vorbei(h,s)),[,o]=this._tag();return n`<div class="li" role="list" aria-label="Tagesplan">${r.map((h,u)=>{let b=k(h.start)>=o,w=n`<button role="listitem" class="z ${this._vorbei(h,s)?"alt":""} ${this._laeuft(h,s)?"lauf":""}" style="--f:${is(h)}"
        ?disabled=${!this._darf(h)} aria-label=${this._label(h)} data-id=${h.id} @click=${()=>this._oeffnen(h)}>
        <time>${this._laeuft(h,s)?"jetzt":W(k(h.start))}${b?n`<small>morgen</small>`:isFinite(k(h.ende))?n`<small>bis ${W(k(h.ende))}</small>`:l}</time>
        <span class="st" aria-hidden="true"><i></i></span><sw-symbol name=${ss[h.art]||"schedule"} groesse="30"></sw-symbol>
        <span><b>${h.titel}</b>${h.text?n`<small class="u">${h.text}</small>`:l}</span></button>`;return u===a&&u>0?n`<div class="jl" aria-hidden="true"><span>${W(s)}</span><i></i></div>${w}`:w})}</div>`}_danach(e){return e.length?n`<div class="dn"><span>Danach:</span>${e.slice(0,4).map(t=>n`<button ?disabled=${!this._darf(t)} data-id=${t.id} aria-label=${this._label(t)} @click=${()=>this._oeffnen(t)}>
      <sw-symbol name=${ss[t.art]||"schedule"} groesse="20"></sw-symbol>${t.titel} <em>${new Date(k(t.start)).toLocaleDateString("de-DE",{weekday:"short"})} ${W(k(t.start))}</em></button>`)}</div>`:l}};Re.properties={ereignisse:{attribute:!1},tag:{type:Number},art:{type:String},jetzt:{type:Number},module:{attribute:!1},_breite:{state:!0}},Re.styles=[z,p`
    :host { display: block; position: relative; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    button[disabled] { cursor: default; }
    .leer { color: var(--sw-leise); font: var(--sw-schrift-text); padding: 10px 2px; }
    /* Zeitachse */
    .ax { position: relative; margin: 6px 0 0; }
    .sp { position: absolute; left: 0; right: 0; height: ${J-8}px; border-radius: 10px; background: color-mix(in srgb, var(--sw-text) 2.5%, transparent); }
    .zk { position: absolute; left: 0; width: calc(var(--kopf) - 8px); display: flex; align-items: center; gap: 8px; font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); }
    .sp { left: var(--kopf); }
    .fl { position: absolute; left: var(--kopf); right: 0; top: 0; bottom: 0; }
    .it { position: absolute; display: flex; align-items: center; gap: 8px; height: ${J-8}px; padding: 0 8px; border-radius: 10px; }
    .it::before { content: ""; position: absolute; left: 0; top: 7px; bottom: 7px; width: var(--bar); border-radius: 8px; background: color-mix(in srgb, var(--f) 26%, transparent); border: 1px solid color-mix(in srgb, var(--f) 55%, transparent); box-sizing: border-box; }
    .it:not([disabled]):hover::before { background: color-mix(in srgb, var(--f) 38%, transparent); }
    .it.pt { padding-left: 0; } .it.pt::before { display: none; }
    .pin { position: relative; flex: none; width: 14px; height: 14px; border-radius: 50%; background: var(--f); box-shadow: 0 0 0 3px var(--sw-flaeche1); }
    .it.alt { opacity: .5; }
    .it .tx { position: relative; min-width: 0; }
    .it b { display: block; font: var(--sw-schrift-klein); font-weight: 700; color: var(--sw-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .it small { display: block; font: var(--sw-schrift-klein); font-size: 11px; color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sk { position: absolute; left: 0; right: 0; height: 22px; border-top: 1px solid var(--sw-linie2); margin-top: 2px; }
    .sk span { position: absolute; top: 5px; transform: translateX(-50%); font: var(--sw-schrift-klein); font-size: 11px; color: var(--sw-leise); font-variant-numeric: tabular-nums; }
    .sk i { position: absolute; top: -4px; width: 1px; height: 4px; background: var(--sw-linie2); }
    .jz { position: absolute; top: -6px; bottom: 0; width: 2px; margin-left: -1px; background: var(--sw-akzent); border-radius: 2px; pointer-events: none; z-index: 2; }
    .jz span { position: absolute; top: -14px; left: 50%; transform: translateX(-50%); font: var(--sw-schrift-etikett); color: var(--sw-auf-akzent); background: var(--sw-akzent); padding: 1px 6px; border-radius: 99px; white-space: nowrap; }
    .nacht { position: absolute; top: 0; background: color-mix(in srgb, var(--sw-grund) 45%, transparent); pointer-events: none; border-radius: 10px; }
    .dn { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 10px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .dn button { display: inline-flex; align-items: center; gap: 6px; color: var(--sw-text); }
    .dn em { font-style: normal; color: var(--sw-leise); }
    /* Liste */
    .li { display: grid; }
    .z { display: grid; grid-template-columns: 58px 22px 34px minmax(0, 1fr); align-items: center; gap: 0 8px; min-height: 52px; padding: 4px 2px; border-radius: 10px; }
    .z:not([disabled]):hover { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    .z.alt { opacity: .5; }
    .z time { font: var(--sw-schrift-klein); font-weight: 700; font-variant-numeric: tabular-nums; color: var(--sw-text); }
    .z time small { display: block; font-weight: 500; color: var(--sw-leise); }
    .st { position: relative; align-self: stretch; display: grid; place-items: center; }
    .st::before { content: ""; position: absolute; top: -4px; bottom: -4px; left: 50%; width: 2px; margin-left: -1px; background: var(--sw-linie2); }
    .z:first-child .st::before { top: 50%; } .z:last-of-type .st::before { bottom: 50%; }
    .st i { position: relative; width: 10px; height: 10px; border-radius: 50%; background: var(--f); box-shadow: 0 0 0 3px var(--sw-flaeche1); }
    .z.lauf .st i { width: 14px; height: 14px; box-shadow: 0 0 0 3px var(--sw-flaeche1), 0 0 0 6px color-mix(in srgb, var(--f) 35%, transparent); }
    .z b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font: var(--sw-schrift-text); font-weight: 600; overflow: hidden; }
    .z small.u { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .jl { display: grid; grid-template-columns: 58px 22px 1fr; gap: 0 8px; align-items: center; height: 18px; }
    .jl span { font: var(--sw-schrift-etikett); color: var(--sw-akzent); }
    .jl i { height: 2px; grid-column: 2 / 4; background: linear-gradient(90deg, var(--sw-akzent), transparent); border-radius: 2px; }
    @media (prefers-reduced-motion: reduce) { .it { transition: none; } }
  `];c("sw-tagesplan",Re);var Ns={muell:"fenster_heizung/mu_get"},$t="sw-n2-abo-",Hs=2e5,Ps=5e3;function Ds(i,e){return i===e?!0:!i||!e?!1:i.state===e.state&&!!i.last_updated&&i.last_updated===e.last_updated}var Qe=class{constructor(){this.beob=new Map;this.abos=new Map;this.zaehler={hass:0,geweckt:0,abo:0}}get hass(){return this._hass}zustand(e){return this._hass?.states?.[e]}setHass(e){let t=this._hass;if(this._hass=e,this.zaehler.hass++,!e)return;if(t?.connection!==e.connection)for(let[r,a]of this.abos)a.hoerer.size&&this.neuVerbinden(r,a);let s=new Set;for(let[r,a]of this.beob)(!t||!Ds(t.states?.[r],e.states?.[r]))&&a.forEach(o=>s.add(o));this.zaehler.geweckt+=s.size,s.forEach(r=>{try{r()}catch(a){console.error("[next2] Beobachter",a)}})}beobachte(e,t){let s=[...new Set(e)];for(let r of s){let a=this.beob.get(r);a||this.beob.set(r,a=new Set),a.add(t)}return()=>{for(let r of s){let a=this.beob.get(r);a?.delete(t),a&&!a.size&&this.beob.delete(r)}}}abo(e,t){let s=this.abos.get(e);if(!s){s={stand:{nr:0,laedt:!0,veraltet:!1},hoerer:new Set};let a=this.lies(e);a!==void 0&&(s.stand={wert:a,nr:0,laedt:!0,veraltet:!0}),this.abos.set(e,s)}s.ende&&(clearTimeout(s.ende),s.ende=void 0),s.hoerer.add(t),s.ab||this.verbinden(e,s);let r=s;return()=>{r.hoerer.delete(t),!r.hoerer.size&&!r.ende&&(r.ende=setTimeout(()=>{r.ende=void 0,this.trennen(r)},Ps))}}stand(e){return this.abos.get(e)?.stand??{nr:0,laedt:!0,veraltet:!1}}aktiveAbos(){return[...this.abos].filter(([,e])=>!!e.ab).map(([e])=>e)}melde(e){this.zaehler.abo++,e.hoerer.forEach(t=>{try{t()}catch(s){console.error("[next2] Abo",s)}})}setze(e,t,s,r){t.stand={wert:s,nr:r,laedt:!1,veraltet:!1},this.schreib(e,s),this.melde(t)}verbinden(e,t){let s=this._hass?.connection;if(t.con=s,!s?.subscribeMessage){t.ab=Promise.resolve(void 0),this.ersatz(e,t);return}t.ab=s.subscribeMessage(r=>{let a=r;this.setze(e,t,a.daten,a.nr??t.stand.nr+1)},{type:"fenster_heizung/abo",modul:e}).catch(async r=>{r?.code==="unknown_command"||r?.code==="not_supported"?await this.ersatz(e,t):(t.stand={...t.stand,laedt:!1,fehler:r?.message||String(r)},this.melde(t))})}async ersatz(e,t){let s=Ns[e];if(!s||!this._hass?.callWS){t.stand={...t.stand,laedt:!1,fehler:"Keine Verbindung"},this.melde(t);return}try{this.setze(e,t,await this._hass.callWS({type:s}),t.stand.nr+1)}catch(r){t.stand={...t.stand,laedt:!1,fehler:r?.message||String(r)},this.melde(t)}}trennen(e){let t=e.ab;e.ab=void 0,t?.then(s=>{try{s?.()}catch{}})}neuVerbinden(e,t){t.con!==this._hass?.connection&&(this.trennen(t),this.verbinden(e,t))}lies(e){try{let t=sessionStorage.getItem($t+e);return t?JSON.parse(t):void 0}catch{return}}schreib(e,t){try{let s=JSON.stringify(t);s.length<=Hs?sessionStorage.setItem($t+e,s):sessionStorage.removeItem($t+e)}catch{}}},N=new Qe;var Ce=class{constructor(e,t){this.host=e;this.ids=t;e.addController(this)}hostConnected(){this.neu()}hostDisconnected(){this.ab?.(),this.ab=void 0}neu(){this.ab?.(),this.ab=N.beobachte(this.ids(),()=>this.host.requestUpdate())}zustand(e){return N.zustand(e)}wert(e){return N.zustand(e)?.state}},Le=class{constructor(e,t){this.host=e;this.modul=t;e.addController(this)}hostConnected(){this.ab=N.abo(this.modul,()=>this.host.requestUpdate())}hostDisconnected(){this.ab?.(),this.ab=void 0}get stand(){return N.stand(this.modul)}get wert(){return this.stand.wert}};var A={erstesBild:0,alt:0,n2:0,fehler:0,seit:typeof performance<"u"?performance.now():0,gesendet:0},Os=15*6e4;function _t(){!A.erstesBild&&typeof performance<"u"&&(A.erstesBild=Math.round(performance.now()))}function Us(){let i=typeof window<"u"&&window.innerWidth||1e3;return i<600?"handy":i<1100?"tablet":"pc"}function as(i=performance.now()){let e=(i-A.seit)/6e4;if(e<1)return null;let t=s=>Math.min(1e4,Math.round(s/e*10)/10);return{type:"fenster_heizung/mess",dev:Us(),laden:Math.min(6e4,A.erstesBild),neu_alt:t(A.alt),neu_n2:t(A.n2),fehler:Math.min(99,A.fehler)}}async function Te(i=performance.now()){let e=as(i),t=N.hass;if(!e||!t?.callWS)return!1;A.alt=A.n2=A.fehler=0,A.seit=i,A.gesendet++;try{return await t.callWS(e),!0}catch{return!1}}var ns=!1;function zt(){ns||typeof window>"u"||(ns=!0,setInterval(()=>{Te()},Os),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&Te()}))}function G(i,e,t=""){A.fehler++;let s=e;try{customElements.get("fenster-heizung-panel")?._errInst?._errSend?.({src:"oberflaeche",kind:String(s?.name||"Fehler").slice(0,60),where:`next2 · ${i}${t?" · "+t:""}`.slice(0,120),msg:String(s?.message||e||"").slice(0,600)})}catch{}console.error(`[next2] ${i}`,e)}var V=class extends d{constructor(){super(...arguments);this.modul="";this.kaputt=!1}render(){if(this.kaputt)return l;try{return this.zeichne()}catch(t){this.kaputt=!0;let s={modul:this.modul||this.localName,fehler:t,wo:this.localName,neu:()=>this.neuStarten()};return queueMicrotask(()=>{let r=new CustomEvent("sw-fehler",{detail:s,bubbles:!0,composed:!0,cancelable:!0});this.dispatchEvent(r)&&G(s.modul,t,s.wo)}),l}}updated(t){super.updated(t),A.n2++}neuStarten(){this.kaputt=!1,this.requestUpdate()}};var os="binary_sensor.strom_waerme_muell_rausstellen";function Bs(i){return i==null?"–":i===0?"heute":i===1?"morgen":`in ${i} Tagen`}var et=class extends V{constructor(){super(...arguments);this.modul="mu";this.aufbauten=0;this.abo=new Le(this,"muell");this.ent=new Ce(this,()=>[os])}updated(t){super.updated(t),this.aufbauten++}zeichne(){let t=this.abo.stand,s=(t.wert?.bins||[]).filter(u=>u.days!=null&&u.state!=="skip").sort((u,b)=>(u.days??99)-(b.days??99))[0],r=t.fehler&&!t.wert?"fehler":t.laedt&&!t.wert?"laedt":t.wert&&t.wert.on===!1?"leer":"normal",a=this.ent.zustand(os),o=a?.state==="on",h=a?.attributes?.arten||[];return n`
      <sw-kennzahl titel="Nächste Abholung" symbol="bin" art="modul-mu" zustand=${r}
        wert=${s?s.name:""} unter=${s?Bs(s.days)+(t.veraltet?" · wird aktualisiert":""):""}
        hinweis=${r==="fehler"?t.fehler||"":"Müllabfuhr ist ausgeschaltet"} aktion=${r==="leer"?"Einrichten":"Erneut versuchen"}></sw-kennzahl>
      <sw-kennzahl titel="Tonne rausstellen" symbol="bin" art=${o?"warnung":"gut"} zustand=${a?"normal":"laedt"}
        wert=${o?"Ja":"Nein"} unter=${o?h.join(", "):"heute nichts"}></sw-kennzahl>
    `}};et.styles=p`
    :host { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--sw-abstand-3); }
  `;c("sw-test-muell",et);var Q=class Q extends d{constructor(){super(),this.ohneRahmen=!1,this.breit=!1}connectedCallback(){super.connectedCallback();let e=t=>{let s=t>=Q.BREIT;s!==this.breit&&(this.breit=s,this.toggleAttribute("breit",s),this.dispatchEvent(new CustomEvent("sw-breite",{detail:{breit:s},bubbles:!0,composed:!0})))};typeof ResizeObserver<"u"&&(this.ro=new ResizeObserver(t=>e(t[0].contentRect.width)),this.ro.observe(this)),e(this.getBoundingClientRect().width)}disconnectedCallback(){super.disconnectedCallback(),this.ro?.disconnect()}render(){return n`<div class="leiste"><slot name="leiste"></slot></div><div class="kopf"><slot name="kopf"></slot></div><div class="inhalt"><slot></slot></div>`}};Q.properties={ohneRahmen:{type:Boolean,attribute:"ohne-rahmen",reflect:!0},breit:{type:Boolean,reflect:!0}},Q.BREIT=1e3,Q.styles=p`
    :host { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto 1fr; grid-template-areas: "leiste kopf" "leiste inhalt"; min-height: 100%; }
    .leiste { grid-area: leiste; min-width: 0; }
    .kopf { grid-area: kopf; min-width: 0; }
    .inhalt { grid-area: inhalt; min-width: 0; display: block; }
    :host([ohne-rahmen]) .leiste, :host([ohne-rahmen]) .kopf, :host(:not([breit])) .leiste, :host(:not([breit])) .kopf { display: none; }
  `;var tt=Q;c("sw-huelle",tt);var ls="sw_n2_leiste_klein",ee=class extends d{constructor(){super();let e=!1;try{e=localStorage.getItem(ls)==="1"}catch{}this.klein=e}geh(e,t=""){x(this,"sw-navigiere",{act:e,k:t,seite:e!=="n2info"})}umschalten(){this.klein=!this.klein;try{localStorage.setItem(ls,this.klein?"1":"0")}catch{}}eintrag(e,t,s=e.id){return n`<button class="e ${e.aktiv?"on":""}" style="--c:${e.farbe}" @click=${()=>this.geh(t,s)}
      title=${e.name} aria-label=${e.name+(e.punkt?" – neue Meldung":"")} aria-current=${e.aktiv?"page":"false"}>
      <span class="s" aria-hidden="true">${L(e.symbol)}</span><span class="t">${e.kurz}</span>${e.punkt?n`<em style="background:${e.punkt}"></em>`:l}</button>`}render(){let e=this.daten;return e?n`<nav aria-label="Seiten">
      <button class="logo" @click=${()=>this.geh("n2info")} title=${"Strom & Wärme · "+e.version} aria-label="Info zu Strom &amp; Wärme"><img src=${e.logo} alt="" draggable="false"><i>N</i></button>
      ${e.heute?this.eintrag(e.heute,"mdgo","st"):l}
      <div class="trenn"></div>
      ${e.favoriten.length?n`<div class="tag">FAVORITEN</div>`:l}
      ${e.favoriten.map(t=>this.eintrag(t,"mdgo"))}
      ${e.aktuell?n`<div class="trenn"></div>${this.eintrag(e.aktuell,"mdgo")}`:l}
      ${this.eintrag({id:"alle",name:`Alle ${e.alle.anzahl} Module`,kurz:`Alle ${e.alle.anzahl}`,farbe:"var(--sw-akzent)",symbol:e.alle.symbol,aktiv:e.alle.offen},"mdrall")}
      <div class="luft"></div>
      ${e.unten.map(t=>this.eintrag(t,t.id))}
      <button class="zu" @click=${()=>this.umschalten()} aria-label=${this.klein?"Leiste ausklappen":"Leiste einklappen"} title=${this.klein?"Ausklappen":"Einklappen"}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </nav>`:l}};ee.properties={daten:{attribute:!1},klein:{type:Boolean,reflect:!0}},ee.styles=[z,p`
    :host { display: block; position: sticky; top: 0; height: 100vh; height: 100dvh; box-sizing: border-box; width: 88px;
      background: var(--sw-flaeche1); border-right: 1px solid var(--sw-linie); transition: width var(--sw-zeit-normal) ease; }
    :host([klein]) { width: 64px; }
    nav { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 14px 0 10px; box-sizing: border-box; overflow-y: auto; scrollbar-width: none; }
    nav::-webkit-scrollbar { display: none; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .logo { position: relative; width: 48px; height: 48px; border-radius: 14px; margin-bottom: 8px; flex: none; }
    .logo img { width: 100%; height: 100%; border-radius: 14px; display: block; }
    .logo i { position: absolute; right: -4px; bottom: -4px; width: 18px; height: 18px; border-radius: 50%; background: var(--sw-info); color: #fff;
      border: 2px solid var(--sw-flaeche1); font: 800 10px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; box-sizing: content-box; }
    :host([klein]) .logo { width: 40px; height: 40px; border-radius: 12px; }
    .e { position: relative; width: 70px; min-height: 56px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 3px; padding: 5px 2px; color: var(--sw-leise); font: 600 10.5px/1.15 var(--sw-schrift-familie); text-align: center; flex: none;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    .e:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .e.on { background: color-mix(in srgb, var(--c, var(--sw-akzent)) 16%, transparent); color: var(--sw-text); }
    .e.on::before { content: ""; position: absolute; left: -9px; top: 12px; bottom: 12px; width: 4px; border-radius: 0 4px 4px 0; background: var(--c, var(--sw-akzent)); }
    .e .s { width: 30px; height: 30px; display: grid; place-items: center; }
    .e .s svg { width: 30px; height: 30px; }
    .e span.t { max-width: 68px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; hyphens: none; }
    .e em { position: absolute; top: 6px; right: 14px; width: 9px; height: 9px; border-radius: 50%; border: 2px solid var(--sw-flaeche1); font-style: normal; }
    :host([klein]) .e { width: 50px; min-height: 46px; }
    :host([klein]) .e span.t { display: none; }
    :host([klein]) .e em { right: 6px; }
    :host([klein]) .e.on::before { left: -7px; }
    .trenn { width: 40px; height: 1px; background: var(--sw-linie2); margin: 6px 0; flex: none; }
    .tag { font: 700 8.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leiser); margin: 4px 0 2px; flex: none; }
    :host([klein]) .tag { display: none; }
    .luft { flex: 1; min-height: 12px; }
    .zu { width: 36px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--sw-leiser); flex: none; margin-top: 4px; }
    .zu:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .zu svg { transition: transform var(--sw-zeit-normal); }
    :host([klein]) .zu svg { transform: rotate(180deg); }
  `];c("sw-seitenleiste",ee);var hs=[["lebendig","Lebendig","Alles an: Advent und Schmuck überall, Neuigkeiten und erste Fragen als Fenster, Sponsor-Hinweise."],["ruhig","Ruhig","Neues sammelt sich in der Glocke, Schmuck nur auf der Startseite, Bewegung dezent, erste Fragen nach drei Tagen."],["wichtig","Nur Wichtiges","Nur Warnungen und Alarme. Keine Hinweise, keine Neuigkeiten, keine Bewegung."]],te=class extends d{constructor(){super(),this.offen="",this.reiter=""}connectedCallback(){super.connectedCallback(),this._zu=e=>{this.offen&&!e.composedPath().includes(this)&&(this.offen="")},this._esc=e=>{e.key==="Escape"&&this.offen&&(this.offen="")},document.addEventListener("pointerdown",this._zu,!0),document.addEventListener("keydown",this._esc)}disconnectedCallback(){super.disconnectedCallback(),this._zu&&document.removeEventListener("pointerdown",this._zu,!0),this._esc&&document.removeEventListener("keydown",this._esc)}zentrale(e,t){let s=[["wichtig","Wichtig",e.wichtig.length],["hinweise","Hinweise",e.hinweise.length],["neu","Neuigkeiten",e.neu.length],["verlauf","Verlauf",0]],r=h=>n`<div class="zr"><i style="background:${h.farbe}"></i>
      <button class="tx" @click=${()=>this.geh(h.act,h.k,h.act==="mdgo")}><b>${h.quelle}</b><span>${h.text}</span></button>
      ${h.knopf?n`<button class="kn" @click=${()=>this.geh(h.act,h.k)}>${h.knopf}</button>`:l}</div>`,a={wichtig:"Nichts Dringendes.",hinweise:"Keine Hinweise – alles in Ordnung.",neu:"Nichts Neues.",verlauf:"Noch nichts gemeldet."},o=t==="verlauf"?e.verlauf.map(h=>n`<div class="zr ${h.offen?"":"erl"}"><i style="background:${h.farbe}"></i><div class="tx"><b>${h.quelle}${h.offen?"":" · erledigt"}</b><span>${h.text}</span></div><time>${h.zeit}</time></div>`):(t==="wichtig"?e.wichtig:t==="hinweise"?e.hinweise:e.neu).map(r);return n`<div class="pop z" role="dialog" aria-label="Mitteilungen">
      <div class="rt" role="tablist">${s.map(([h,u,b])=>n`<button role="tab" class="${h===t?"on":""} ${h==="wichtig"&&b?"w":""}" aria-selected=${h===t} @click=${()=>{this.reiter=h}}>${u}${b?n`<i>${b}</i>`:l}</button>`)}</div>
      ${o.length?o:n`<div class="leer">${a[t]}</div>`}
      ${t==="hinweise"&&e.hinweise.length?n`<button class="lnk" @click=${()=>this.geh("mdgo","st",!0)}>Alle Hinweise auf der Startseite ›</button>`:l}</div>`}zeigeInfo(){this.offen="profil"}geh(e,t="",s=!1){this.offen="",x(this,"sw-navigiere",{act:e,k:t,seite:s})}render(){let e=this.daten;if(!e)return l;let t=e.zentrale,s=t.wichtig.length+t.hinweise.length+t.neu.length,r=t.wichtig.length,a=this.reiter||(t.wichtig.length?"wichtig":t.hinweise.length?"hinweise":t.neu.length?"neu":"verlauf");return n`<header>
      <div class="t">${e.symbol?n`<span class="s" aria-hidden="true">${L(e.symbol)}</span>`:l}<div><b>${e.titel}</b>${e.unter?n`<small>${e.unter}</small>`:l}</div></div>
      <button class="such" @click=${()=>this.geh("n2suche","",!0)} aria-label="Suchen (Strg+K)">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        Suchen oder Befehl …<kbd>Strg K</kbd></button>
      <div class="r">
        ${e.aktionen.map(o=>n`<button class="akt ${o.haupt?"haupt":""}" @click=${()=>this.geh(o.act,o.k||"")}>${o.text}</button>`)}
        ${e.chip?n`<button class="chip" @click=${()=>this.geh(e.chip.act,e.chip.k)} title="Jetzt neu laden">↻ ${e.chip.text}</button>`:l}
        ${e.wetter?n`<button class="wx" @click=${()=>this.geh(e.wetter.act,e.wetter.k,!0)} aria-label=${"Wetter: "+e.wetter.text}>${L(e.wetter.symbol)}${e.wetter.text}</button>`:l}
        <button class="ib ${this.offen==="glocke"?"auf":""}" @click=${()=>{this.offen=this.offen==="glocke"?"":"glocke",this.reiter=""}} aria-label=${"Meldungen"+(s?": "+s:"")} aria-expanded=${this.offen==="glocke"} style=${r?"--sw-warnung: var(--sw-schlecht)":""}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${s?n`<em>${s}</em>`:l}</button>
        <button class="av ${this.offen==="profil"?"auf":""}" @click=${()=>{this.offen=this.offen==="profil"?"":"profil"}} aria-label="Profil und Info" aria-expanded=${this.offen==="profil"}>${(e.profil.name||"?").trim().charAt(0).toUpperCase()}</button>
      </div>
      ${this.offen==="glocke"?this.zentrale(t,a):l}
      ${this.offen==="profil"?n`<div class="pop" role="dialog" aria-label="Profil und Info">
        <div class="wer"><span class="av" aria-hidden="true">${(e.profil.name||"?").trim().charAt(0).toUpperCase()}</span>${e.profil.name}</div>
        ${e.profil.menue.map(o=>n`<button class="mz" @click=${()=>this.geh(o.act,o.k||"")}><span class="s" aria-hidden="true">${L(o.symbol||"")}</span>${o.text}</button>`)}
        <div class="ru"><h5>RUHIGER MODUS</h5><div class="w" role="radiogroup" aria-label="Ruhiger Modus">${hs.map(([o,h])=>n`<button role="radio" aria-checked=${e.ruhe===o} class=${e.ruhe===o?"on":""} @click=${()=>x(this,"sw-navigiere",{act:"n2ruhe",k:o})}>${h}</button>`)}</div>
          <p>${hs.find(o=>o[0]===e.ruhe)?.[2]||""}</p></div>
        <div class="info">${e.profil.info.map(([o,h])=>n`<span>${o}</span><b>${h}</b>`)}</div>
        <button class="lnk" @click=${()=>this.geh("mver")}>Änderungen ansehen ›</button></div>`:l}
    </header>`}};te.properties={daten:{attribute:!1},offen:{state:!0},reiter:{state:!0}},te.styles=[z,p`
    :host { display: block; position: sticky; top: 0; z-index: 5; }
    header { height: 64px; box-sizing: border-box; display: flex; align-items: center; gap: 14px; padding: 0 22px;
      background: color-mix(in srgb, var(--sw-grund) 88%, transparent); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--sw-linie); color: var(--sw-text); font-family: var(--sw-schrift-familie); }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .t { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 0 1 auto; }
    .t .s { width: 34px; height: 34px; display: grid; place-items: center; flex: none; }
    .t .s svg { width: 34px; height: 34px; }
    .t div { min-width: 0; }
    .t b { display: block; font: 700 17px/1.2 var(--sw-schrift-familie); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .t small { display: block; font: 500 12.5px/1.3 var(--sw-schrift-familie); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .such { flex: 0 1 380px; margin: 0 auto; height: 38px; border-radius: 12px; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2);
      display: flex; align-items: center; gap: 9px; padding: 0 12px; color: var(--sw-leise); font: 500 13.5px var(--sw-schrift-familie); min-width: 160px; }
    .such:hover { border-color: var(--sw-akzent); color: var(--sw-text); }
    .such kbd { margin-left: auto; font: 600 11px var(--sw-schrift-familie); border: 1px solid var(--sw-linie2); border-radius: 6px; padding: 1px 6px; color: var(--sw-leiser); }
    .r { display: flex; align-items: center; gap: 8px; flex: none; }
    .akt { height: 36px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--sw-linie2); font: 600 13px var(--sw-schrift-familie); display: flex; align-items: center; }
    .akt:hover { background: var(--sw-flaeche2); }
    .akt.haupt { background: var(--sw-akzent); border-color: var(--sw-akzent); color: var(--sw-auf-akzent); }
    .wx { height: 36px; padding: 0 12px 0 6px; border-radius: 999px; border: 1px solid var(--sw-linie2); display: flex; align-items: center; gap: 6px; font: 600 13px var(--sw-schrift-familie); }
    .wx svg { width: 24px; height: 24px; }
    .wx:hover, .ib:hover { background: var(--sw-flaeche2); }
    .ib { position: relative; width: 38px; height: 38px; border-radius: 12px; border: 1px solid var(--sw-linie2); display: grid; place-items: center; }
    .ib.auf { background: var(--sw-flaeche2); }
    .ib em { position: absolute; top: -6px; right: -6px; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; border-radius: 9px; background: var(--sw-warnung);
      color: #1a1200; font: 800 10.5px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; }
    .av { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #6366f1, var(--sw-akzent)); display: grid; place-items: center;
      font: 700 14px var(--sw-schrift-familie); color: #fff; }
    .av.auf { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
    .pop { position: absolute; top: 58px; right: 18px; width: 340px; max-height: min(70vh, 520px); overflow: auto; z-index: 20; box-sizing: border-box;
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-karte); box-shadow: var(--sw-schatten-hoch, 0 12px 32px rgba(0,0,0,.35));
      padding: 10px; font-family: var(--sw-schrift-familie); color: var(--sw-text); }
    .pop h4 { margin: 4px 6px 8px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); }
    .hw { display: flex; gap: 10px; width: 100%; padding: 9px 8px; border-radius: 10px; align-items: flex-start; }
    .hw:hover, .mz:hover { background: var(--sw-flaeche2); }
    .hw i { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex: none; }
    .hw b { display: block; font: 700 10px/1.2 var(--sw-schrift-familie); letter-spacing: .08em; color: var(--sw-leise); text-transform: uppercase; }
    .hw span { font: 500 13px/1.35 var(--sw-schrift-familie); }
    .pop.z { width: 400px; }
    .rt { display: flex; gap: 2px; padding: 3px; margin: 2px 2px 8px; border-radius: 11px; background: var(--sw-flaeche2); }
    .rt button { flex: 1; text-align: center; padding: 6px 4px; border-radius: 8px; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); white-space: nowrap; }
    .rt button.on { background: var(--sw-flaeche1); color: var(--sw-text); box-shadow: 0 1px 2px rgba(0,0,0,.2); }
    .rt i { font-style: normal; margin-left: 4px; padding: 0 6px; border-radius: 9px; background: var(--sw-linie2); font: 700 10.5px/16px var(--sw-schrift-familie); }
    .rt button.w i { background: var(--sw-schlecht); color: #fff; }
    .zr { display: flex; gap: 10px; align-items: flex-start; padding: 9px 8px; border-radius: 10px; }
    .zr:hover { background: var(--sw-flaeche2); }
    .zr > i { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex: none; }
    .zr .tx { flex: 1; min-width: 0; text-align: left; }
    .zr .tx b { display: block; font: 700 10px/1.2 var(--sw-schrift-familie); letter-spacing: .08em; color: var(--sw-leise); text-transform: uppercase; }
    .zr .tx span { font: 500 13px/1.35 var(--sw-schrift-familie); }
    .zr .kn { flex: none; padding: 5px 10px; border-radius: 8px; background: var(--sw-akzent); color: var(--sw-auf-akzent); font: 700 12px var(--sw-schrift-familie); align-self: center; }
    .zr time { flex: none; font: 600 11px var(--sw-schrift-familie); color: var(--sw-leiser); }
    .zr.erl { opacity: .6; }
    .zr.erl .tx span { text-decoration: line-through; text-decoration-color: var(--sw-leiser); }
    .leer { padding: 14px 8px; color: var(--sw-leise); font: 500 13px var(--sw-schrift-familie); }
    .lnk { display: block; padding: 8px; color: var(--sw-akzent); font: 600 12.5px var(--sw-schrift-familie); }
    .wer { display: flex; align-items: center; gap: 10px; padding: 6px 6px 10px; border-bottom: 1px solid var(--sw-linie); margin-bottom: 6px; font: 700 14px var(--sw-schrift-familie); }
    .mz { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 8px; border-radius: 10px; font: 600 13.5px var(--sw-schrift-familie); }
    .mz .s { width: 22px; height: 22px; display: grid; place-items: center; }
    .mz .s svg { width: 22px; height: 22px; }
    .chip { height: 32px; padding: 0 12px; border-radius: 999px; display: flex; align-items: center; gap: 6px; font: 600 12.5px var(--sw-schrift-familie);
      color: var(--sw-info); background: color-mix(in srgb, var(--sw-info) 14%, transparent); border: 1px solid color-mix(in srgb, var(--sw-info) 40%, transparent); white-space: nowrap; }
    .ru { margin: 6px 0 2px; padding: 8px 6px 4px; border-top: 1px solid var(--sw-linie); }
    .ru h5 { margin: 0 2px 6px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); }
    .ru .w { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 3px; border-radius: 11px; background: var(--sw-flaeche2); }
    .ru .w button { text-align: center; padding: 7px 4px; border-radius: 8px; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); }
    .ru .w button.on { background: var(--sw-flaeche1); color: var(--sw-text); box-shadow: 0 1px 2px rgba(0,0,0,.2); }
    .ru p { margin: 6px 2px 0; font: 500 12px/1.4 var(--sw-schrift-familie); color: var(--sw-leise); }
    .info { margin-top: 6px; padding: 8px; border-top: 1px solid var(--sw-linie); display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font: 500 12.5px var(--sw-schrift-familie); }
    .info span { color: var(--sw-leise); }
    .info b { text-align: right; font-weight: 600; }
  `];c("sw-kopf",te);var se=class extends d{constructor(){super();this.vorher=null;this._taste=t=>{if((t.ctrlKey||t.metaKey)&&!t.altKey&&t.key.toLowerCase()==="k"){let s=this.getRootNode().host;if(s&&s.offsetParent===null&&getComputedStyle(s).position!=="fixed")return;t.preventDefault(),this.offen?this.zu():this.auf()}};this.offen=!1,this.q="",this.wahl=0}connectedCallback(){super.connectedCallback(),document.addEventListener("keydown",this._taste)}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("keydown",this._taste)}auf(t=""){this.vorher=this.getRootNode().activeElement||document.activeElement,this.q=t,this.wahl=0,this.offen=!0,this.updateComplete.then(()=>this.renderRoot.querySelector("input")?.focus())}zu(){this.offen=!1;try{this.vorher?.focus?.()}catch{}}flach(t){return t.flatMap(s=>s.treffer)}geh(t){this.zu(),x(this,"sw-navigiere",{act:t.act,k:t.k||"",seite:!!t.seite})}taste(t,s){t.key==="Escape"?(t.preventDefault(),this.zu()):t.key==="ArrowDown"?(t.preventDefault(),this.wahl=Math.min(s.length-1,this.wahl+1),this.sichtbar()):t.key==="ArrowUp"?(t.preventDefault(),this.wahl=Math.max(0,this.wahl-1),this.sichtbar()):t.key==="Enter"&&s[this.wahl]&&(t.preventDefault(),this.geh(s[this.wahl]))}sichtbar(){this.updateComplete.then(()=>this.renderRoot.querySelector(".t.w")?.scrollIntoView({block:"nearest"}))}render(){if(!this.offen)return l;let t=[];try{t=(this.quelle?.(this.q.trim())||[]).filter(a=>a.treffer.length)}catch(a){console.error("[next2] Suche",a)}let s=this.flach(t),r=0;return n`<div class="hg" @click=${()=>this.zu()}></div>
      <div class="f" role="dialog" aria-modal="true" aria-label="Suche">
        <div class="k"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input type="text" .value=${this.q} placeholder="Suchen oder Befehl … z. B. „Auto bis 7 Uhr laden“" aria-label="Suchen" autocomplete="off" enterkeyhint="search"
            role="combobox" aria-expanded="true" aria-controls="ergebnis" aria-activedescendant=${s.length?`t${this.wahl}`:""}
            @input=${a=>{this.q=a.target.value,this.wahl=0}} @keydown=${a=>this.taste(a,s)}>
          <button @click=${()=>this.zu()}>Esc</button></div>
        <div class="l" id="ergebnis" role="listbox">
          ${t.length?t.map(a=>n`<h5>${a.titel}</h5>${a.treffer.map(o=>{let h=r++;return n`<button class="t ${h===this.wahl?"w":""}" id=${"t"+h} role="option" aria-selected=${h===this.wahl}
              @click=${()=>this.geh(o)} @mousemove=${()=>{this.wahl!==h&&(this.wahl=h)}}>
              <span class="s" aria-hidden="true">${o.symbol?L(o.symbol):l}</span><span class="x"><b>${o.text}</b>${o.unter?n`<small>${o.unter}</small>`:l}</span><kbd>↵</kbd></button>`})}`):n`<div class="leer">Nichts gefunden für „${this.q}“.<br>Versuch es mit einem anderen Wort, zum Beispiel Preis, Batterie, Wetter oder Sommer.</div>`}
        </div>
        <div class="fuss"><span>↑ ↓ auswählen</span><span>↵ öffnen</span><span>Esc schließen</span></div>
      </div>`}};se.properties={offen:{type:Boolean,reflect:!0},q:{state:!0},wahl:{state:!0}},se.styles=[z,p`
    :host { display: none; }
    :host([offen]) { display: block; position: fixed; inset: 0; z-index: 50; font-family: var(--sw-schrift-familie); color: var(--sw-text); }
    .hg { position: absolute; inset: 0; background: rgba(0,0,0,.45); }
    .f { position: absolute; left: 50%; top: 10vh; transform: translateX(-50%); width: min(640px, calc(100vw - 32px)); max-height: 72vh; display: flex; flex-direction: column;
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: 18px; box-shadow: 0 24px 60px rgba(0,0,0,.45); overflow: hidden; }
    @media (max-width: 640px) { .f { inset: 0; left: 0; top: 0; transform: none; width: 100%; max-height: none; height: 100%; border-radius: 0; border: 0; } }
    .k { display: flex; align-items: center; gap: 10px; padding: 0 14px; height: 56px; border-bottom: 1px solid var(--sw-linie); flex: none; }
    .k input { all: unset; flex: 1; font: 500 16px var(--sw-schrift-familie); color: var(--sw-text); }
    .k input::placeholder { color: var(--sw-leiser); }
    .k button { all: unset; cursor: pointer; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); border: 1px solid var(--sw-linie2); border-radius: 7px; padding: 3px 8px; }
    .l { overflow-y: auto; padding: 6px 8px 10px; }
    h5 { margin: 10px 8px 4px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); text-transform: uppercase; }
    .t { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 10px; border-radius: 10px; }
    .t.w { background: color-mix(in srgb, var(--sw-akzent) 14%, transparent); }
    .t .s { width: 28px; height: 28px; display: grid; place-items: center; flex: none; color: var(--sw-leise); }
    .t .s svg { width: 26px; height: 26px; }
    .t b { display: block; font: 600 14px/1.3 var(--sw-schrift-familie); }
    .t small { display: block; font: 500 12px/1.35 var(--sw-schrift-familie); color: var(--sw-leise); }
    .t .x { min-width: 0; }
    .t kbd { margin-left: auto; font: 600 11px var(--sw-schrift-familie); color: var(--sw-leiser); visibility: hidden; }
    .t.w kbd { visibility: visible; }
    .leer { padding: 22px 12px; text-align: center; color: var(--sw-leise); font: 500 13.5px/1.5 var(--sw-schrift-familie); }
    .fuss { flex: none; display: flex; gap: 14px; padding: 8px 14px; border-top: 1px solid var(--sw-linie); font: 500 11.5px var(--sw-schrift-familie); color: var(--sw-leiser); }
    @media (max-width: 640px) { .fuss { display: none; } }
  `];c("sw-suche",se);var Ws=["einstellungen","labs","lounge","store","ort"],js=/^[a-z][a-z0-9_]{0,31}$/;function Ne(i){let e=String(i||"").split(/[?#]/)[0].split("/").filter(Boolean);return e.length?e[0]==="m"&&e[1]&&js.test(e[1])?{art:"modul",id:e[1]}:Ws.includes(e[0])&&e.length===1?{art:e[0]}:null:null}function ds(i){return i.art==="modul"?`/m/${i.id}`:`/${i.art}`}function ps(i,e){return!!i&&!!e&&i.art===e.art&&(i.art!=="modul"||i.id===e.id)}var st=class{constructor(){this.aktuell=null;this.wechsel=0}ausRoute(e){let t=Ne(e?.path);return!t||ps(t,this.aktuell)?null:(this.aktuell=t,t)}melde(e,t,s=!1){let r=(e||"").replace(/\/$/,"")+ds(t);if(this.aktuell=t,!(typeof location>"u"||location.pathname===r||!e)){s=s||!Ne(location.pathname.slice(e.length));try{s?history.replaceState(history.state,"",r):history.pushState(null,"",r),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:s}})),this.wechsel++}catch{}}}},Et=new st;function U(i){return String(i||"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss").replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u").replace(/\s+/g," ").trim()}var Z=i=>String(i).padStart(2,"0");function At(i){let e=U(i),t=/\bhalb (\d{1,2})\b/.exec(e);if(t){let s=(+t[1]+23)%24;return`${Z(s)}:30`}return t=/\bviertel nach (\d{1,2})\b/.exec(e),t&&+t[1]<24?`${Z(+t[1])}:15`:(t=/\bviertel vor (\d{1,2})\b/.exec(e),t&&+t[1]<25?`${Z((+t[1]+23)%24)}:45`:(t=/\b(\d{1,2})[:.](\d{2})\b/.exec(e),t&&+t[1]<24&&+t[2]<60?`${Z(+t[1])}:${t[2]}`:(t=/\b(\d{1,2}) ?uhr(?: (\d{1,2}))?\b/.exec(e),t&&+t[1]<24&&(!t[2]||+t[2]<60)?`${Z(+t[1])}:${Z(+(t[2]||0))}`:(t=/\b(\d{1,2})h\b/.exec(e),t&&+t[1]<24?`${Z(+t[1])}:00`:null))))}function St(i){let e=U(i),t=/\b(\d{1,3}) ?(?:%|prozent)/.exec(e)||/\bauf (\d{1,3})\b(?! ?uhr)(?!:)/.exec(e);if(!t)return null;let s=+t[1];return s>=10&&s<=100?s:null}function Mt(i){let e=U(i),t=/\b(\d+)\b/.exec(e);if(t)return+t[1];let s=["null","eins","zwei","drei","vier","funf","sechs","sieben","acht","neun","zehn","elf","zwolf"],r=e.split(" ").find(a=>s.includes(a)||a==="eine"||a==="einen"||a==="ein");return r?r.startsWith("ein")?1:s.indexOf(r):null}function Rt(i,...e){let t=U(i).split(" ");return e.every(s=>s.some(r=>{let a=U(r);return a.includes(" ")?U(i).includes(a):t.some(o=>o.startsWith(a))}))}var ie=class extends d{constructor(){super(),this.offen=!1,this.laeuft=!1}render(){let e=this.daten;return e?n`<sw-blatt ?offen=${this.offen} titel=${e.titel} @sw-schliessen=${()=>{this.offen=!1,x(this,"sw-schliessen")}}>
      ${e.symbol?n`<span slot="symbol" class="s">${L(e.symbol)}</span>`:l}
      ${e.laedt?n`<div class="laedt">Wird gerechnet …</div>`:n`<div class="z">${e.zeilen.map(([t,s])=>n`<span>${t}</span><b>${s}</b>`)}</div>`}
      ${e.fehler?n`<p class="h f">${e.fehler}</p>`:e.hinweis?n`<p class="h">${e.hinweis}</p>`:l}
      <div slot="fuss" class="fuss">
        <sw-knopf art="leise" @click=${()=>{this.offen=!1,x(this,"sw-schliessen")}}>Abbrechen</sw-knopf>
        <sw-knopf art="haupt" ?gesperrt=${!!(e.laedt||e.gesperrt||this.laeuft)} @click=${()=>{!e.laedt&&!e.gesperrt&&!this.laeuft&&x(this,"sw-ausfuehren")}}>${this.laeuft?"Läuft …":e.knopf}</sw-knopf>
      </div>
    </sw-blatt>`:l}};ie.properties={daten:{attribute:!1},offen:{type:Boolean,reflect:!0},laeuft:{type:Boolean}},ie.styles=p`
    .z { display: grid; grid-template-columns: auto 1fr; gap: 10px 16px; padding: 4px 2px 8px; font: 500 14px/1.35 var(--sw-schrift-familie); color: var(--sw-text); }
    .z span { color: var(--sw-leise); }
    .z b { text-align: right; font-weight: 650; }
    .h { margin: 6px 0 0; padding: 10px 12px; border-radius: 12px; background: var(--sw-flaeche2); font: 500 13px/1.45 var(--sw-schrift-familie); color: var(--sw-leise); }
    .f { color: var(--sw-schlecht); background: color-mix(in srgb, var(--sw-schlecht) 10%, transparent); }
    .laedt { padding: 18px 0; color: var(--sw-leise); font: 500 13px var(--sw-schrift-familie); }
    .fuss { display: flex; gap: 10px; justify-content: flex-end; width: 100%; }
    .s { display: inline-grid; place-items: center; width: 28px; height: 28px; }
    .s svg { width: 28px; height: 28px; }
  `;c("sw-befehl",ie);var re=class extends d{constructor(){super(),this.name="",this.fehler=[],this.addEventListener("sw-fehler",e=>{let t=e;t.preventDefault(),t.stopPropagation(),G(t.detail.modul,t.detail.fehler,t.detail.wo);let s=t.detail.fehler;this.fehler=[...this.fehler,{...t.detail,text:String(s?.message||s||"")}]})}neuLaden(){let e=this.fehler;this.fehler=[],e.forEach(t=>{try{t.neu()}catch(s){G(t.modul,s,"neu laden")}})}render(){if(!this.fehler.length)return n`<slot></slot>`;let e=this.fehler[0].text;return n`<div hidden><slot></slot></div>
      <sw-bereich zustand="fehler" symbol="wrench" titel=${`${this.name||"Dieser Bereich"} hat gerade ein Problem`}
        text="Der Rest läuft weiter. Der Fehler steht im Fehlerprotokoll." aktion="Neu laden" @sw-aktion=${()=>this.neuLaden()}></sw-bereich>
      ${e?n`<small>${e.slice(0,160)}</small>`:l}`}};re.properties={name:{type:String},fehler:{state:!0}},re.styles=p`
    :host { display: block; }
    small { display: block; margin-top: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); text-align: center; overflow-wrap: anywhere; }
  `;c("sw-fehlergrenze",re);var Is={stufe:"N2.7",befehle:{uhrzeit:At,prozent:St,zahl:Mt,enthaelt:Rt,norm:U},huelle:{router:Et,seiteAusPfad:Ne},tokensCss:Ve,tokenNamen:Xt,rueckmeldung:yt,daten:N,SwModul:V,fehlerMelden:G,messung:A,bildFertig:_t,messSenden:Te};globalThis.swNext2=Is;zt();})();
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
