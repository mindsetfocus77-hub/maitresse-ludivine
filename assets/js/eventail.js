/* L'éventail : 32 plis rigides, dentelle en texture, ombre portée. WebGL pur, sans librairie.
   Rien ne bouge tout seul : on ne redessine que si l'ouverture ou l'inclinaison changent. */
(function () {
  'use strict';
  var PLIS = 32, PHI = 5.6 * Math.PI / 180, ANGLE = PLIS * PHI;

  /* ---------- rendu ---------- */
  var VS = 'attribute vec3 p;attribute vec2 u;attribute vec3 n;uniform vec2 V;uniform vec2 O;uniform vec3 T;uniform vec3 D;varying vec2 v;varying vec3 N;' +
    'mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}' +
    'void main(){mat3 M=ry(T.y)*rx(T.x)*rz(T.z);vec3 q=M*p;N=M*n;v=u;float w=1.-q.z/(V.y*2.2);vec2 c=O+D.xy+q.xy/w*D.z;gl_Position=vec4(c/V*2.-1.,0.,1.);}';
  var FS = 'precision highp float;varying vec2 v;varying vec3 N;uniform sampler2D t;uniform vec3 A;uniform vec3 B;uniform vec4 S;' +
    'void main(){if(v.x>1.5){float d=length(v-vec2(3.));if(d>1.)discard;float h=smoothstep(1.,.2,d)*.7+smoothstep(.45,.0,length(v-vec2(2.7,3.35)))*.6;vec3 m=mix(A,B,h)*1.2;float a=smoothstep(1.,.9,d);gl_FragColor=S.a>0.?vec4(S.rgb*a*S.a,a*S.a):vec4(m*a,a);return;}' +
    'if(S.a>0.){float a=texture2D(t,v,3.).r*S.a;gl_FragColor=vec4(S.rgb*a,a);return;}' +
    'float a=smoothstep(.04,.9,texture2D(t,v,-.6).r);float r=smoothstep(.25,.95,texture2D(t,v,2.).r);vec3 m=normalize(N);if(m.z<0.)m=-m;' +
    'float l=clamp(dot(m,normalize(vec3(-.62,.42,.66))),0.,1.);float s=pow(clamp(dot(m,normalize(vec3(-.36,.25,.9))),0.,1.),14.);' +
    'vec3 k=mix(A,B,clamp(l*l*.34*(.25+r)+s*.42*r*r*r,0.,1.));gl_FragColor=vec4(k*a,a);}';

  function hex(h) { h = h.trim().replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }

  function Eventail(canvas, image, o) {
    var gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error('webgl');
    this.c = canvas; this.gl = gl; this.o = Object.assign({ pivot: [.5, 0], rayon: .5, max: 5.2, ombre: .4, dx: .02, dy: -.035 }, o);
    this.ouv = 0; this.cible = [0, 0]; this.inc = [0, 0]; this.rz = 0; this.sale = true;
    var sh = function (t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    var p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    this.U = {}; ['V', 'O', 'T', 'D', 'A', 'B', 'S'].forEach(function (k) { this.U[k] = gl.getUniformLocation(p, k); }, this);
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    [['p', 3, 0], ['u', 2, 12], ['n', 3, 20]].forEach(function (a) { var l = gl.getAttribLocation(p, a[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, 32, a[2]); });
    // WebGL 1 : texture en puissance de deux pour les mipmaps
    var W = Math.min(Math.pow(2, Math.round(Math.log(image.naturalWidth || image.width) / Math.LN2)), gl.getParameter(gl.MAX_TEXTURE_SIZE));
    var k = document.createElement('canvas'); k.width = W; k.height = W / 2; k.getContext('2d').drawImage(image, 0, 0, W, W / 2);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, k); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
    var e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.data = new Float32Array((PLIS + 2) * 6 * 8);
    this.couleurs(); this.taille();
    var me = this; if (window.ResizeObserver) new ResizeObserver(function () { me.taille(); }).observe(canvas);
  }
  Eventail.prototype.couleurs = function () {
    var s = getComputedStyle(this.c); this.A = hex(s.getPropertyValue('--dent')); this.B = hex(s.getPropertyValue('--dent-l')); this.S = hex(s.getPropertyValue('--dent-o')); this.sale = true; this.demande();
  };
  Eventail.prototype.taille = function () {
    var d = Math.min(devicePixelRatio || 1, 2), w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h; this.d = d;
    var W = Math.round(w * d), H = Math.round(h * d); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
    this.sale = true; this.dessine();
  };
  Eventail.prototype.ouvre = function (x) { x = Math.max(0, Math.min(1, x)); if (Math.abs(x - this.ouv) < 1e-5) return; this.ouv = x; this.sale = true; this.demande(); };
  Eventail.prototype.incline = function (x, y) { this.cible = [x, y]; this.demande(); };
  Eventail.prototype.demande = function () {
    if (this.raf) return; var me = this;
    this.raf = requestAnimationFrame(function () {
      me.raf = 0; var a = me.cible[0] - me.inc[0], b = me.cible[1] - me.inc[1];
      if (Math.abs(a) + Math.abs(b) > .0008) { me.inc[0] += a * .12; me.inc[1] += b * .12; me.sale = true; }
      if (me.sale) { me.dessine(); if (Math.abs(a) + Math.abs(b) > .0008) me.demande(); }
    });
  };
  Eventail.prototype.geo = function (R) {
    // chaque pli est rigide (angle PHI) : ouvrir = étaler les arêtes, la profondeur suit
    var del = (.16 + (this.o.max - .16) * this.ouv) * Math.PI / 180, beta = Math.acos(Math.min(1, Math.cos(PHI) / Math.cos(del)));
    var D = this.data, k = 0, deb = Math.PI / 2 + PLIS * del / 2 + (1 - this.ouv) * (this.o.ferme || 0), a0 = (Math.PI + ANGLE) / 2;
    var ar = function (i) { var a = deb - i * del, b = i % 2 ? beta : 0; return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]; };
    var uv = function (r, i) { var a = a0 - i * PHI; return [.5 + r * Math.cos(a) * .499, r * Math.sin(a) * .998]; };
    for (var i = 0; i < PLIS; i++) {
      var e = ar(i), f = ar(i + 1), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], z = (i - PLIS / 2) * .0009 * R;
      var L = Math.hypot(n[0], n[1], n[2]) || 1, r = 1.012 / Math.cos(PHI / 2), c = [[0, e, i], [r, e, i], [r, f, i + 1], [0, e, i], [r, f, i + 1], [0, f, i + 1]];
      for (var j = 0; j < 6; j++) { var q = c[j], t = uv(q[0], q[2]); D[k++] = q[1][0] * q[0] * R; D[k++] = q[1][1] * q[0] * R; D[k++] = q[1][2] * q[0] * R + z; D[k++] = t[0]; D[k++] = t[1]; D[k++] = n[0] / L; D[k++] = n[1] / L; D[k++] = n[2] / L; }
    }
    var b = R * .021; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (s) { D[k++] = s[0] * b; D[k++] = s[1] * b; D[k++] = R * .03; D[k++] = 3 + s[0]; D[k++] = 3 + s[1]; D[k++] = 0; D[k++] = 0; D[k++] = 1; });
    return k / 8;
  };
  Eventail.prototype.dessine = function () {
    if (!this.w) return; this.sale = false;
    var gl = this.gl, o = this.o, U = this.U, d = this.d, R = (typeof o.rayon === 'function' ? o.rayon(this.w, this.h) : o.rayon * this.w) * d, W = this.c.width, H = this.c.height;
    var pv = typeof o.pivot === 'function' ? o.pivot(this.w, this.h) : [o.pivot[0] * this.w, o.pivot[1] * this.h];
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    var n = this.geo(R); gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW);
    gl.uniform2f(U.V, W, H); gl.uniform2f(U.O, pv[0] * d, pv[1] * d); gl.uniform3f(U.T, this.inc[1], this.inc[0], this.rz);
    gl.uniform3fv(U.A, this.A); gl.uniform3fv(U.B, this.B);
    if (o.ombre) { gl.uniform3f(U.D, R * o.dx, R * o.dy, 1.01); gl.uniform4f(U.S, this.S[0], this.S[1], this.S[2], o.ombre); gl.drawArrays(gl.TRIANGLES, 0, n); }
    gl.uniform3f(U.D, 0, 0, 1); gl.uniform4f(U.S, 0, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, n);
  };
  Eventail.prototype.jette = function () { cancelAnimationFrame(this.raf); this.raf = 1; var e = this.gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); this.c.remove(); };
  window.Eventail = Eventail;
})();
