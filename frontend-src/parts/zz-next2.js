/* next2 – neue Oberfläche (Lit + TypeScript). Automatisch aus frontend-next2/ erzeugt (esbuild). Nicht von Hand ändern. */
"use strict";(()=>{var lt=globalThis,ht=lt.ShadowRoot&&(lt.ShadyCSS===void 0||lt.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,yt=Symbol(),Bt=new WeakMap,j=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==yt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(ht&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=Bt.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&Bt.set(e,t))}return t}toString(){return this.cssText}},ct=r=>new j(typeof r=="string"?r:r+"",void 0,yt),p=(r,...t)=>{let e=r.length===1?r[0]:t.reduce((s,i,n)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[n+1],r[0]);return new j(e,r,yt)},It=(r,t)=>{if(ht)r.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=lt.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,r.appendChild(s)}},kt=ht?r=>r:r=>r instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return ct(e)})(r):r;var{is:we,defineProperty:ve,getOwnPropertyDescriptor:$e,getOwnPropertyNames:xe,getOwnPropertySymbols:ye,getPrototypeOf:ke}=Object,pt=globalThis,Vt=pt.trustedTypes,_e=Vt?Vt.emptyScript:"",Ae=pt.reactiveElementPolyfillSupport,B=(r,t)=>r,_t={toAttribute(r,t){switch(t){case Boolean:r=r?_e:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,t){let e=r;switch(t){case Boolean:e=r!==null;break;case Number:e=r===null?null:Number(r);break;case Object:case Array:try{e=JSON.parse(r)}catch{e=null}}return e}},Ft=(r,t)=>!we(r,t),Gt={attribute:!0,type:String,converter:_t,reflect:!1,useDefault:!1,hasChanged:Ft};Symbol.metadata??=Symbol("metadata"),pt.litPropertyMetadata??=new WeakMap;var C=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=Gt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&ve(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:n}=$e(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:i,set(o){let b=i?.call(this);n?.call(this,o),this.requestUpdate(t,b,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??Gt}static _$Ei(){if(this.hasOwnProperty(B("elementProperties")))return;let t=ke(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(B("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(B("properties"))){let e=this.properties,s=[...xe(e),...ye(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(kt(i))}else t!==void 0&&e.push(kt(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return It(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:_t).toAttribute(e,s.type);this._$Em=t,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let n=s.getPropertyOptions(i),o=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:_t;this._$Em=i;let b=o.fromAttribute(e,n.type);this[i]=b??this._$Ej?.get(i)??b,this._$Em=null}}requestUpdate(t,e,s,i=!1,n){if(t!==void 0){let o=this.constructor;if(i===!1&&(n=this[t]),s??=o.getPropertyOptions(t),!((s.hasChanged??Ft)(n,e)||s.useDefault&&s.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:n},o){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),n!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,n]of s){let{wrapped:o}=n,b=this[i];o!==!0||this._$AL.has(i)||b===void 0||this.C(i,void 0,n,b)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};C.elementStyles=[],C.shadowRootOptions={mode:"open"},C[B("elementProperties")]=new Map,C[B("finalized")]=new Map,Ae?.({ReactiveElement:C}),(pt.reactiveElementVersions??=[]).push("2.1.2");var Nt=globalThis,qt=r=>r,dt=Nt.trustedTypes,Kt=dt?dt.createPolicy("lit-html",{createHTML:r=>r}):void 0,te="$lit$",N=`lit$${Math.random().toFixed(9).slice(2)}$`,ee="?"+N,Ee=`<${ee}>`,L=document,V=()=>L.createComment(""),G=r=>r===null||typeof r!="object"&&typeof r!="function",Tt=Array.isArray,ze=r=>Tt(r)||typeof r?.[Symbol.iterator]=="function",At=`[ 	
\f\r]`,I=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Xt=/-->/g,Zt=/>/g,P=RegExp(`>|${At}(?:([^\\s"'>=/]+)(${At}*=${At}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Jt=/'/g,Yt=/"/g,se=/^(?:script|style|textarea|title)$/i,Pt=r=>(t,...e)=>({_$litType$:r,strings:t,values:e}),a=Pt(1),A=Pt(2),je=Pt(3),M=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),Qt=new WeakMap,U=L.createTreeWalker(L,129);function re(r,t){if(!Tt(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return Kt!==void 0?Kt.createHTML(t):t}var Se=(r,t)=>{let e=r.length-1,s=[],i,n=t===2?"<svg>":t===3?"<math>":"",o=I;for(let b=0;b<e;b++){let u=r[b],g,m,d=-1,w=0;for(;w<u.length&&(o.lastIndex=w,m=o.exec(u),m!==null);)w=o.lastIndex,o===I?m[1]==="!--"?o=Xt:m[1]!==void 0?o=Zt:m[2]!==void 0?(se.test(m[2])&&(i=RegExp("</"+m[2],"g")),o=P):m[3]!==void 0&&(o=P):o===P?m[0]===">"?(o=i??I,d=-1):m[1]===void 0?d=-2:(d=o.lastIndex-m[2].length,g=m[1],o=m[3]===void 0?P:m[3]==='"'?Yt:Jt):o===Yt||o===Jt?o=P:o===Xt||o===Zt?o=I:(o=P,i=void 0);let _=o===P&&r[b+1].startsWith("/>")?" ":"";n+=o===I?u+Ee:d>=0?(s.push(g),u.slice(0,d)+te+u.slice(d)+N+_):u+N+(d===-2?b:_)}return[re(r,n+(r[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},F=class r{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let n=0,o=0,b=t.length-1,u=this.parts,[g,m]=Se(t,e);if(this.el=r.createElement(g,s),U.currentNode=this.el.content,e===2||e===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(i=U.nextNode())!==null&&u.length<b;){if(i.nodeType===1){if(i.hasAttributes())for(let d of i.getAttributeNames())if(d.endsWith(te)){let w=m[o++],_=i.getAttribute(d).split(N),O=/([.?@])?(.*)/.exec(w);u.push({type:1,index:n,name:O[2],strings:_,ctor:O[1]==="."?zt:O[1]==="?"?St:O[1]==="@"?Ct:D}),i.removeAttribute(d)}else d.startsWith(N)&&(u.push({type:6,index:n}),i.removeAttribute(d));if(se.test(i.tagName)){let d=i.textContent.split(N),w=d.length-1;if(w>0){i.textContent=dt?dt.emptyScript:"";for(let _=0;_<w;_++)i.append(d[_],V()),U.nextNode(),u.push({type:2,index:++n});i.append(d[w],V())}}}else if(i.nodeType===8)if(i.data===ee)u.push({type:2,index:n});else{let d=-1;for(;(d=i.data.indexOf(N,d+1))!==-1;)u.push({type:7,index:n}),d+=N.length-1}n++}}static createElement(t,e){let s=L.createElement("template");return s.innerHTML=t,s}};function H(r,t,e=r,s){if(t===M)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,n=G(t)?void 0:t._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(r),i._$AT(r,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=H(r,i._$AS(r,t.values),i,s)),t}var Et=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??L).importNode(e,!0);U.currentNode=i;let n=U.nextNode(),o=0,b=0,u=s[0];for(;u!==void 0;){if(o===u.index){let g;u.type===2?g=new q(n,n.nextSibling,this,t):u.type===1?g=new u.ctor(n,u.name,u.strings,this,t):u.type===6&&(g=new Mt(n,this,t)),this._$AV.push(g),u=s[++b]}o!==u?.index&&(n=U.nextNode(),o++)}return U.currentNode=L,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},q=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=H(this,t,e),G(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==M&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):ze(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&G(this._$AH)?this._$AA.nextSibling.data=t:this.T(L.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=F.createElement(re(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let n=new Et(i,this),o=n.u(this.options);n.p(e),this.T(o),this._$AH=n}}_$AC(t){let e=Qt.get(t.strings);return e===void 0&&Qt.set(t.strings,e=new F(t)),e}k(t){Tt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let n of t)i===e.length?e.push(s=new r(this.O(V()),this.O(V()),this,this.options)):s=e[i],s._$AI(n),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=qt(t).nextSibling;qt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},D=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,n){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=l}_$AI(t,e=this,s,i){let n=this.strings,o=!1;if(n===void 0)t=H(this,t,e,0),o=!G(t)||t!==this._$AH&&t!==M,o&&(this._$AH=t);else{let b=t,u,g;for(t=n[0],u=0;u<n.length-1;u++)g=H(this,b[s+u],e,u),g===M&&(g=this._$AH[u]),o||=!G(g)||g!==this._$AH[u],g===l?t=l:t!==l&&(t+=(g??"")+n[u+1]),this._$AH[u]=g}o&&!i&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},zt=class extends D{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}},St=class extends D{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}},Ct=class extends D{constructor(t,e,s,i,n){super(t,e,s,i,n),this.type=5}_$AI(t,e=this){if((t=H(this,t,e,0)??l)===M)return;let s=this._$AH,i=t===l&&s!==l||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,n=t!==l&&(s===l||i);i&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Mt=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){H(this,t)}};var Ce=Nt.litHtmlPolyfillSupport;Ce?.(F,q),(Nt.litHtmlVersions??=[]).push("3.3.3");var ie=(r,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let n=e?.renderBefore??null;s._$litPart$=i=new q(t.insertBefore(V(),n),n,void 0,e??{})}return i._$AI(r),i};var Ut=globalThis,c=class extends C{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=ie(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return M}};c._$litElement$=!0,c.finalized=!0,Ut.litElementHydrateSupport?.({LitElement:c});var Me=Ut.litElementPolyfillSupport;Me?.({LitElement:c});(Ut.litElementVersions??=[]).push("4.2.2");function f(r,t){customElements.get(r)||customElements.define(r,t)}var K=class extends c{constructor(){super(),this.version=""}render(){return a`<b>next2</b><span>Werkzeug bereit${this.version?a` · ${this.version}`:""}</span>`}};K.properties={version:{type:String}},K.styles=p`
    :host { display: inline-flex; align-items: center; gap: 8px; font: 600 13px/1.2 Roboto, Arial, sans-serif; color: var(--primary-text-color, #e8eef7); }
    b { color: #2dd4bf; }
  `;f("sw-hallo",K);var ut={dunkel:{grund:"#0b0f15",flaeche1:"#121821",flaeche2:"#18202b",flaeche3:"#202a37",linie:"rgba(255,255,255,.07)",linie2:"rgba(255,255,255,.12)",text:"#e8eef7",leise:"#8b98ab",leiser:"#5d6a7d"},hell:{grund:"#eef2f7",flaeche1:"#ffffff",flaeche2:"#f3f6fa",flaeche3:"#e3e8ef",linie:"rgba(15,23,42,.08)",linie2:"rgba(15,23,42,.14)",text:"#0f172a",leise:"#5b6b80",leiser:"#94a3b8"}},ft={dunkel:{akzent:"#2dd4bf","auf-akzent":"#042f2a",sonne:"#fbbf24",gut:"#34d399",schlecht:"#f87171",info:"#60a5fa",warnung:"#fb923c"},hell:{akzent:"#0d9488","auf-akzent":"#ffffff",sonne:"#b45309",gut:"#047857",schlecht:"#dc2626",info:"#2563eb",warnung:"#c2410c"}},Lt={st:"#6f97e8",gr:"#60a5fa",fh:"#fb923c",ww:"#f87171",en:"#facc15",gs:"#fbbf24",lu:"#67e8f9",rb:"#c4b5fd",wp:"#ef4444",ev:"#60a5fa",wx:"#38bdf8",ga:"#4ade80",sf:"#f43f5e",pl:"#06b6d4",bt:"#a78bfa",dt:"#e879f9",wa:"#94a3b8",sp:"#fde047",mu:"#84cc16",li:"#fde68a",ef:"#2dd4bf",ab:"#34d399",sr:"#c084fc",mk:"#f472b6"},mt={familie:'Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif',anzeige:"700 40px/1.1",titel:"700 24px/1.2",abschnitt:"600 17px/1.3",text:"500 14px/1.45",klein:"500 12px/1.4",etikett:"700 10.5px/1.3"},Ot={1:"4px",2:"8px",3:"12px",4:"16px",6:"24px",8:"32px",12:"48px"},Rt={chip:"999px",knopf:"12px",karte:"18px",flaeche:"22px"},ne={dunkel:{ebene1:"0 4px 14px rgba(0,0,0,.25)",ebene2:"0 12px 30px rgba(0,0,0,.5)"},hell:{ebene1:"0 2px 8px rgba(15,23,42,.06)",ebene2:"0 12px 30px rgba(15,23,42,.14)"}},Ht={schnell:"120ms",normal:"220ms",ruhig:"600ms",kurve:"cubic-bezier(.2,.8,.2,1)"},Dt=(r,t)=>`--sw-${r}: var(--sw-thema-${r}, ${t});`,E=(r,t="")=>Object.entries(r).map(([e,s])=>Dt(t+e,s)).join(`
  `),Ne=Object.entries(mt).filter(([r])=>r!=="familie").map(([r,t])=>Dt(`schrift-${r}`,`${t} var(--sw-schrift-familie)`)).join(`
  `),gt=`
:host {
  ${E(ut.dunkel)}
  ${E(ft.dunkel)}
  ${E(Lt,"modul-")}
  ${Dt("schrift-familie",mt.familie)}
  ${Ne}
  ${E(Ot,"abstand-")}
  ${E(Rt,"rund-")}
  ${E(ne.dunkel,"schatten-")}
  ${E(Ht,"zeit-")}
  color-scheme: dark;
}
:host([hell]) {
  ${E(ut.hell)}
  ${E(ft.hell)}
  ${E(ne.hell,"schatten-")}
  color-scheme: light;
}
@media (prefers-reduced-motion: reduce) {
  :host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }
}`,ae=p`${ct(gt)}`,oe=[...gt.matchAll(/(--sw-[a-z0-9-]+):/g)].map(r=>r[1]).filter((r,t,e)=>e.indexOf(r)===t);var X=class extends c{constructor(){super(),this.hell=!1}render(){return a`<slot></slot>`}};X.properties={hell:{type:Boolean,reflect:!0}},X.styles=[ae,p`
    :host { display: block; background: var(--sw-grund); color: var(--sw-text); font: var(--sw-schrift-text); }
  `];f("sw-wurzel",X);var bt=class extends c{render(){let t=e=>a`<div class="feld"><i style="background:var(--sw-${e})"></i><b>${e}</b><small>--sw-${e}</small></div>`;return a`
      <div class="zwei">
        <div>
          <section><h2>Flächen und Text</h2><div class="reihe">${Object.keys(ut.dunkel).map(t)}</div></section>
          <section><h2>Bedeutung</h2><div class="reihe">${Object.keys(ft.dunkel).map(t)}</div></section>
          <section><h2>Module</h2><div class="reihe">${Object.keys(Lt).map(e=>a`<span class="modul" style="border-color:var(--sw-modul-${e})">${e}</span>`)}</div></section>
        </div>
        <div>
          <section class="schrift"><h2>Schrift</h2>${Object.keys(mt).filter(e=>e!=="familie").map(e=>a`<div><code>${e}</code><span style="font:var(--sw-schrift-${e})${e==="etikett"?";letter-spacing:.12em;text-transform:uppercase":""}">${e==="anzeige"?"71 %":"Strom & Wärme"}</span></div>`)}</section>
          <section><h2>Abstände · Rundungen · Bewegung</h2>
            <div class="reihe" style="align-items:flex-end">${Object.keys(Ot).map(e=>a`<i class="ab" style="width:var(--sw-abstand-${e});height:var(--sw-abstand-${e})"></i>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3)">${Object.keys(Rt).map(e=>a`<div class="rund" style="border-radius:var(--sw-rund-${e})">${e}</div>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3);font:var(--sw-schrift-klein);color:var(--sw-leise)">${Object.entries(Ht).map(([e,s])=>e==="kurve"?l:a`<span>${e} ${s}</span>`)}</div>
          </section>
        </div>
      </div>`}};bt.styles=p`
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
  `;f("sw-token-tafel",bt);var wt=class extends c{render(){return a`<slot></slot>`}};wt.styles=p`:host { display: block; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }`;f("sw-etikett",wt);var $=r=>r&&r!=="neutral"?`var(--sw-${r})`:"var(--sw-leise)",z=p`
  :focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
`;function x(r,t,e={}){r.dispatchEvent(new CustomEvent(t,{detail:e,bubbles:!0,composed:!0}))}var Z=class extends c{constructor(){super(),this.art="neutral",this.punkt=!1}updated(){this.style.setProperty("--c",$(this.art))}render(){return a`${this.punkt?a`<i></i>`:""}<slot></slot>`}};Z.properties={art:{type:String,reflect:!0},punkt:{type:Boolean}},Z.styles=p`
    :host { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: var(--sw-rund-chip);
      font: var(--sw-schrift-klein); font-weight: 600; white-space: nowrap; color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
      background: color-mix(in srgb, var(--c) 14%, transparent); box-sizing: border-box; }
    :host([art="neutral"]), :host(:not([art])) { color: var(--sw-text); border-color: var(--sw-linie2); background: transparent; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
    :host([art="neutral"]) i, :host(:not([art])) i { background: var(--sw-leise); }
  `;f("sw-chip",Z);var le={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},he=r=>(...t)=>({_$litDirective$:r,values:t}),vt=class{constructor(t){}get _$AU(){return this._$AM._$AU}_$AT(t,e,s){this._$Ct=t,this._$AM=e,this._$Ci=s}_$AS(t,e){return this.update(t,e)}update(t,e){return this.render(...e)}};var J=class extends vt{constructor(t){if(super(t),this.it=l,t.type!==le.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(t){if(t===l||t==null)return this._t=void 0,this.it=t;if(t===M)return t;if(typeof t!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(t===this.it)return this._t;this.it=t;let e=[t];return e.raw=e,this._t={_$litType$:this.constructor.resultType,strings:e,values:[]}}};J.directiveName="unsafeHTML",J.resultType=1;var ce=he(J);var Wt=null;function pe(r,t){if(!Wt){let e=customElements.get("fenster-heizung-panel");if(!e)return"";Wt=Object.create(e.prototype)}try{return Wt._gx(r,t)||""}catch{return""}}var Y=class extends c{constructor(){super(),this.name="",this.groesse=24}render(){let t=pe(this.name,this.groesse);return t?a`${ce(t)}`:a`<span style="width:${this.groesse}px;height:${this.groesse}px"></span>${l}`}};Y.properties={name:{type:String},groesse:{type:Number}},Y.styles=p`:host { display: inline-grid; place-items: center; flex: none; line-height: 0; } svg { display: block; }`;f("sw-symbol",Y);var Q=class extends c{constructor(){super(),this.art="normal",this.gesperrt=!1,this.symbol="",this.klein=!1}_klick(t){this.gesperrt&&(t.stopPropagation(),t.preventDefault())}render(){return a`<button part="knopf" ?disabled=${this.gesperrt} aria-disabled=${this.gesperrt?"true":"false"} @click=${this._klick}>${this.symbol?a`<sw-symbol name=${this.symbol} groesse=${this.klein?16:20}></sw-symbol>`:l}<slot></slot></button>`}};Q.properties={art:{type:String,reflect:!0},gesperrt:{type:Boolean,reflect:!0},symbol:{type:String},klein:{type:Boolean,reflect:!0}},Q.styles=[z,p`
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
  `];f("sw-knopf",Q);var tt=class extends c{constructor(){super(),this.optionen=[],this.wert="",this.beschriftung=""}_setze(t){t!==this.wert&&(this.wert=t,x(this,"sw-wechsel",{wert:t}))}_taste(t){let e=this.optionen.findIndex(n=>n.wert===this.wert),s=t.key==="ArrowRight"?1:t.key==="ArrowLeft"?-1:0;if(!s||!this.optionen.length)return;t.preventDefault();let i=this.optionen[(e+s+this.optionen.length)%this.optionen.length];this._setze(i.wert),this.updateComplete.then(()=>this.renderRoot.querySelector('[aria-checked="true"]')?.focus())}render(){return a`<div role="radiogroup" aria-label=${this.beschriftung||"Auswahl"} @keydown=${this._taste}>${this.optionen.map(t=>a`
      <button role="radio" aria-checked=${t.wert===this.wert?"true":"false"} tabindex=${t.wert===this.wert?0:-1} @click=${()=>this._setze(t.wert)}>${t.text}</button>`)}</div>`}};tt.properties={optionen:{type:Array},wert:{type:String,reflect:!0},beschriftung:{type:String}},tt.styles=[z,p`
    :host { display: inline-flex; }
    div { display: flex; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-knopf); padding: 3px; gap: 2px; }
    button { border: 0; background: none; color: var(--sw-leise); font: var(--sw-schrift-text); font-weight: 600; padding: 6px 14px; border-radius: 9px; cursor: pointer;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    button[aria-checked="true"] { background: var(--sw-flaeche3); color: var(--sw-text); }
  `];f("sw-umschalter",tt);var et=class extends c{constructor(){super(),this.an=!1,this.gesperrt=!1,this.beschriftung=""}_um(){this.gesperrt||(this.an=!this.an,x(this,"sw-wechsel",{an:this.an}))}render(){return a`<button role="switch" aria-checked=${this.an?"true":"false"} aria-label=${this.beschriftung||"Schalter"} ?disabled=${this.gesperrt} @click=${this._um}></button>`}};et.properties={an:{type:Boolean,reflect:!0},gesperrt:{type:Boolean,reflect:!0},beschriftung:{type:String}},et.styles=[z,p`
    :host { display: inline-flex; }
    button { width: 46px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; cursor: pointer; background: var(--sw-flaeche3);
      transition: background var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    button::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: var(--sw-leise);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), background var(--sw-zeit-normal); }
    :host([an]) button { background: var(--sw-akzent); }
    :host([an]) button::after { transform: translateX(18px); background: #fff; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; }
  `];f("sw-schalter",et);var st=class extends c{constructor(){super(),this.titel="",this.symbol="",this.wert="",this.einheit="",this.art="neutral",this.zustand="normal",this.hinweis="",this.aktion="",this.unter=""}_aktion(){x(this,"sw-aktion",{titel:this.titel,zustand:this.zustand})}_kopf(){return a`<div class="h">${this.symbol?a`<sw-symbol name=${this.symbol} groesse="26"></sw-symbol>`:l}<span>${this.titel}</span></div>`}render(){let t=this.zustand;return t==="laedt"?a`<div class="k" aria-busy="true" aria-label=${`${this.titel} lädt`}><div class="h"><span class="sk" style="width:26px;height:26px;border-radius:50%"></span><span class="sk" style="width:90px;height:12px"></span></div>
        <span class="sk" style="width:110px;height:28px;margin-top:4px"></span><span class="sk" style="width:100%;height:22px;margin-top:auto"></span></div>`:t==="fehler"?a`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="w" style="color:var(--sw-leise)">—</div>
        <div class="f">${this.hinweis||"Kein Wert"}</div>${this.aktion?a`<sw-knopf klein @click=${this._aktion}>${this.aktion}</sw-knopf>`:l}</div>`:t==="leer"?a`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="l">${this.hinweis||"Noch nicht eingerichtet."}</div>
        ${this.aktion?a`<sw-knopf art="haupt" klein @click=${this._aktion}>＋ ${this.aktion}</sw-knopf>`:l}</div>`:a`<div class="k" role="group" aria-label=${`${this.titel}: ${this.wert} ${this.einheit}`}>${this._kopf()}
      <div class="w" style="color:${this.art==="neutral"?"var(--sw-text)":$(this.art)}">${this.wert}${this.einheit?a`<small>${this.einheit}</small>`:l}</div>
      ${this.unter?a`<div class="u">${this.unter}</div>`:l}<slot name="verlauf"></slot></div>`}};st.properties={titel:{type:String},symbol:{type:String},wert:{type:String},einheit:{type:String},art:{type:String},zustand:{type:String,reflect:!0},hinweis:{type:String},aktion:{type:String},unter:{type:String}},st.styles=p`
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
  `;f("sw-kennzahl",st);var rt=class extends c{constructor(){super(),this.symbol="",this.titel="",this.unter="",this.wert="",this.oeffnen=!1}_los(){this.oeffnen&&x(this,"sw-oeffnen",{titel:this.titel})}_taste(t){this.oeffnen&&(t.key==="Enter"||t.key===" ")&&(t.preventDefault(),this._los())}render(){return a`<div class="z" role=${this.oeffnen?"button":"listitem"} tabindex=${this.oeffnen?0:-1} @click=${this._los} @keydown=${this._taste}>
      ${this.symbol?a`<sw-symbol name=${this.symbol} groesse="30"></sw-symbol>`:l}
      <div class="t"><b>${this.titel}</b>${this.unter?a`<small>${this.unter}</small>`:l}</div>
      ${this.wert?a`<span class="w">${this.wert}</span>`:l}<slot name="ende"></slot>${this.oeffnen?a`<span class="p" aria-hidden="true">›</span>`:l}</div>`}};rt.properties={symbol:{type:String},titel:{type:String},unter:{type:String},wert:{type:String},oeffnen:{type:Boolean,reflect:!0}},rt.styles=[z,p`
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
  `];f("sw-zeile",rt);var it=class extends c{constructor(){super(),this.titel=""}render(){return a`${this.titel?a`<div class="e">${this.titel}</div>`:l}<div role="list"><slot></slot></div>`}};it.properties={titel:{type:String}},it.styles=p`
    :host { display: block; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 12px 16px 4px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 0 4px; }
    ::slotted(sw-zeile:not(:last-child)) { border-bottom: 1px solid var(--sw-linie); }
  `;f("sw-liste",it);var nt=class extends c{constructor(){super(),this.wert=0,this.art="akzent",this.groesse=80,this.text="",this.symbol="",this.beschriftung=""}render(){let t=this.groesse,e=Math.max(4,Math.round(t*.11)),s=(t-e)/2,i=2*Math.PI*s,n=Math.max(0,Math.min(100,Number(this.wert)||0)),o=i*n/100;return a`<svg width=${t} height=${t} viewBox="0 0 ${t} ${t}" role="img" aria-label=${this.beschriftung||`${Math.round(n)} %`}>
        ${A`<circle cx=${t/2} cy=${t/2} r=${s} fill="none" stroke="var(--sw-flaeche3)" stroke-width=${e}></circle>
        <circle class="v" cx=${t/2} cy=${t/2} r=${s} fill="none" stroke=${$(this.art)} stroke-width=${e} stroke-linecap="round" stroke-dasharray="${o} ${i}"></circle>`}
      </svg><div class="m" style="font-size:${Math.round(t*.24)}px">${this.symbol?a`<sw-symbol name=${this.symbol} groesse=${Math.round(t*.5)}></sw-symbol>`:this.text||l}</div>`}};nt.properties={wert:{type:Number},art:{type:String},groesse:{type:Number},text:{type:String},symbol:{type:String},beschriftung:{type:String}},nt.styles=p`
    :host { display: inline-grid; place-items: center; position: relative; flex: none; }
    svg { display: block; transform: rotate(-90deg); }
    .m { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    circle.v { transition: stroke-dasharray var(--sw-zeit-ruhig) var(--sw-zeit-kurve); }
  `;f("sw-ring",nt);var at=class extends c{constructor(){super(),this.zustand="leer",this.symbol="",this.titel="",this.text="",this.aktion=""}render(){let t=this.zustand;return a`<div class="b" role=${t==="fehler"?"alert":"status"} aria-busy=${t==="laedt"?"true":"false"}>
      ${t==="laedt"?a`<span class="dreh" aria-hidden="true"></span>`:this.symbol?a`<sw-symbol name=${this.symbol} groesse="48"></sw-symbol>`:l}
      <b>${this.titel||(t==="laedt"?"Lädt …":t==="fehler"?"Das hat nicht geklappt":"Noch leer")}</b>
      ${this.text?a`<p>${this.text}</p>`:l}
      ${this.aktion&&t!=="laedt"?a`<sw-knopf art=${t==="leer"?"haupt":"normal"} @click=${()=>x(this,"sw-aktion",{zustand:t})}>${this.aktion}</sw-knopf>`:l}</div>`}};at.properties={zustand:{type:String,reflect:!0},symbol:{type:String},titel:{type:String},text:{type:String},aktion:{type:String}},at.styles=p`
    :host { display: block; }
    .b { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 28px 20px; border-radius: var(--sw-rund-karte);
      border: 1px dashed var(--sw-linie2); background: color-mix(in srgb, var(--sw-flaeche1) 60%, transparent); }
    :host([zustand="fehler"]) .b { border: 1px solid color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: color-mix(in srgb, var(--sw-schlecht) 6%, var(--sw-flaeche1)); }
    b { font: var(--sw-schrift-abschnitt); }
    p { margin: 0; font: var(--sw-schrift-text); color: var(--sw-leise); max-width: 420px; }
    .dreh { width: 34px; height: 34px; border-radius: 50%; border: 3px solid var(--sw-flaeche3); border-top-color: var(--sw-akzent); animation: d 0.9s linear infinite; }
    @keyframes d { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dreh { animation: none; } }
  `;f("sw-bereich",at);function ue(r){if(!(r>0))return 1;let t=Math.pow(10,Math.floor(Math.log10(r))),e=r/t;return(e<=1?1:e<=2?2:e<=2.5?2.5:e<=5?5:10)*t}var de=(r,t)=>r.toLocaleString("de-DE",{minimumFractionDigits:0,maximumFractionDigits:t}),ot=class extends c{constructor(){super(),this.typ="balken",this.beschriftungen=[],this.reihen=[],this.gestapelt=!1,this.einheit="",this.hoehe=200,this.dezimal=1,this.auswahl=-1,this.titel="",this._b=600}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(t=>{let e=Math.round(t[0].contentRect.width);e>0&&e!==this._b&&(this._b=e)}),this._ro.observe(this)}disconnectedCallback(){this._ro?.disconnect(),super.disconnectedCallback()}willUpdate(t){t.has("beschriftungen")&&this.auswahl>=this.beschriftungen.length&&(this.auswahl=-1)}_waehle(t){let e=this.beschriftungen.length,s=t<0||t>=e?-1:t;s!==this.auswahl&&(this.auswahl=s,x(this,"sw-auswahl",{index:s}))}_taste(t){let e=this.beschriftungen.length;if(e)if(t.key==="ArrowRight"||t.key==="ArrowLeft"){t.preventDefault();let s=t.key==="ArrowRight"?1:-1;this._waehle(this.auswahl<0?s>0?0:e-1:Math.max(0,Math.min(e-1,this.auswahl+s)))}else t.key==="Escape"&&this._waehle(-1)}render(){let t=this.beschriftungen.length,e=this.reihen||[],s=38,i=Math.max(120,this._b-s),n=this.hoehe,o=8,b=h=>e.reduce((v,y)=>v+Math.max(0,y.werte[h]??0),0),u=this.gestapelt?Math.max(0,...Array.from({length:t},(h,v)=>b(v))):Math.max(0,...e.flatMap(h=>h.werte.map(v=>v??0))),g=ue(u),m=h=>o+(n-o)*(1-h/g),d=t?i/t:i,w=[];for(let h of[0,.5,1])w.push(A`<line x1="0" x2=${i} y1=${m(g*h)} y2=${m(g*h)} stroke="var(--sw-linie)" stroke-width="1"></line>`);if(this.typ==="balken"){let h=this.gestapelt?1:Math.max(1,e.length),v=Math.max(2,d*.62/h);for(let y=0;y<t;y++){let T=0;e.forEach((k,S)=>{let R=Math.max(0,k.werte[y]??0);if(!R)return;let ge=y*d+(d-v*h)/2+(this.gestapelt?0:S*v),jt=this.gestapelt?m(T+R):m(R),be=(this.gestapelt?m(T):m(0))-jt;T+=this.gestapelt?R:0,w.push(A`<rect x=${ge} y=${jt} width=${v-(this.gestapelt?0:1)} height=${Math.max(0,be)} rx=${Math.min(4,v/3)} fill=${$(k.art)} opacity=${this.auswahl>=0&&this.auswahl!==y?.45:1}></rect>`)})}}else e.forEach((h,v)=>{let y="",T=!1;if(h.werte.forEach((k,S)=>{if(k==null){T=!1;return}y+=`${T?"L":"M"}${(S+.5)*d},${m(k)} `,T=!0}),v===0&&e.length===1&&y){let k=h.werte.map((S,R)=>S==null?null:[(R+.5)*d,m(S)]).filter(Boolean);k.length>1&&w.push(A`<path d="M${k[0][0]},${m(0)} ${k.map(S=>`L${S[0]},${S[1]}`).join(" ")} L${k[k.length-1][0]},${m(0)} Z" fill=${$(h.art)} opacity="0.14"></path>`)}w.push(A`<path d=${y} fill="none" stroke=${$(h.art)} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>`),this.auswahl>=0&&h.werte[this.auswahl]!=null&&w.push(A`<circle cx=${(this.auswahl+.5)*d} cy=${m(h.werte[this.auswahl])} r="5" fill=${$(h.art)} stroke="var(--sw-flaeche1)" stroke-width="2"></circle>`)});this.auswahl>=0&&w.push(A`<line x1=${(this.auswahl+.5)*d} x2=${(this.auswahl+.5)*d} y1=${o} y2=${n} stroke="var(--sw-text)" stroke-opacity=".35"></line>`);for(let h=0;h<t;h++)w.push(A`<rect class="f" x=${h*d} y="0" width=${d} height=${n} @click=${()=>this._waehle(h===this.auswahl?-1:h)} @pointerenter=${v=>{v.pointerType==="mouse"&&this._waehle(h)}}></rect>`);let _=Math.max(1,Math.ceil(t/7)),O=this.beschriftungen.map((h,v)=>[h,v]).filter(([,h])=>h%_===0||h===t-1),W=this.auswahl,fe=s+(W+.5)*d,me=Math.min(Math.max(fe,80),this._b-80);return a`
      ${e.length>1?a`<div class="leg">${e.map(h=>a`<span><i style="background:${$(h.art)}"></i>${h.name}</span>`)}</div>`:l}
      <div class="d" tabindex="0" role="img" aria-label=${this.titel||"Diagramm"} @keydown=${this._taste} @pointerleave=${h=>{h.pointerType==="mouse"&&this._waehle(-1)}}>
        ${[0,.5,1].map(h=>a`<span class="y" style="top:${m(g*h)}px">${de(g*h,g<10?1:0)}</span>`)}
        <svg width=${this._b} height=${n} viewBox="${-s} 0 ${this._b} ${n}">${w}</svg>
        ${W>=0?a`<div class="tip" style="left:${me}px" role="status"><b>${this.beschriftungen[W]}</b>${e.map(h=>a`<div><i style="background:${$(h.art)}"></i>${h.name}: ${h.werte[W]==null?"–":`${de(h.werte[W],this.dezimal)} ${this.einheit}`}</div>`)}</div>`:l}
      </div>
      <div class="x">${O.map(([h,v])=>a`<span style="left:${s+(v+.5)*d}px">${h}</span>`)}</div>`}};ot.properties={typ:{type:String},beschriftungen:{type:Array},reihen:{type:Array},gestapelt:{type:Boolean},einheit:{type:String},hoehe:{type:Number},dezimal:{type:Number},auswahl:{type:Number},titel:{type:String},_b:{state:!0}},ot.styles=[z,p`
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
  `];f("sw-diagramm",ot);var $t=class extends c{render(){let t=a`<svg slot="verlauf" height="30" viewBox="0 0 200 30" width="100%" preserveAspectRatio="none"><path d="M0 28 C30 27 50 22 70 16 S110 4 130 6 160 14 200 20" fill="none" stroke="var(--sw-sonne)" stroke-width="2.5"/></svg>`;return a`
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
      <div class="r">${["house","pvRoof","battery","grid","car","washer","thermostat","windowOpen","flow","weather","bell","tune"].map(e=>a`<sw-symbol name=${e} groesse="36"></sw-symbol>`)}</div>`}};$t.styles=p`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--sw-abstand-4); }
    sw-etikett { margin: var(--sw-abstand-6) 0 var(--sw-abstand-3); }
    sw-etikett:first-child { margin-top: 0; }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); align-items: center; }
    .cap { font: var(--sw-schrift-klein); color: var(--sw-leiser); margin-top: var(--sw-abstand-2); }
  `;f("sw-bausteine-tafel",$t);var Te=Array.from({length:19},(r,t)=>`${t+1}.`),Pe=[4.1,3.2,9.8,5.1,3.6,10.2,7.5,8.1,6.9,7.4,5,8.8,9.3,7.9,6.1,5.4,4.2,6.6,9.8],Ue=[1.2,.8,1.6,.9,.7,1.9,1.3,1.8,.9,1.1,1.6,1.2,1.9,1.5,.9,.8,.7,1.3,1.6],Le=[2.1,2.9,3.6,3,2.2,3.9,2.5,3.8,1.9,2.3,1.4,2.6,2.9,2.2,3.1,4.4,3.3,2.1,.4],xt=class extends c{render(){return a`
      <div class="g">
        <div class="k"><sw-etikett>Verbrauch je Tag – woher</sw-etikett>
          <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" titel="Verbrauch je Tag" auswahl="18" .beschriftungen=${Te}
            .reihen=${[{name:"Sonne",art:"sonne",werte:Pe},{name:"Akku",art:"gut",werte:Ue},{name:"Netz",art:"schlecht",werte:Le}]}></sw-diagramm></div>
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
      </div>`}};xt.styles=p`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g { display: grid; grid-template-columns: 1.6fr 1fr; gap: var(--sw-abstand-4); }
    .k { min-width: 0; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 16px 18px; }
    sw-etikett { margin-bottom: var(--sw-abstand-3); }
    .r { display: flex; gap: var(--sw-abstand-6); align-items: center; }
    .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sw-abstand-4); margin-top: var(--sw-abstand-4); }
  `;f("sw-bausteine-tafel2",xt);var Oe={stufe:"N1.3",tokensCss:gt,tokenNamen:oe};globalThis.swNext2=Oe;})();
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
