# Security headers, included at server level AND re-included in any location
# that sets its own add_header (nginx does not inherit add_header into such
# locations — forgetting this silently drops the headers).
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header X-Frame-Options "DENY" always;
# Microphone stays available to this origin only (mic practice mode needs it);
# camera/geolocation/payment stay off.
add_header Permissions-Policy "microphone=(self), camera=(), geolocation=(), payment=()" always;
# 'unsafe-inline' for styles is needed by VexFlow/React inline style attributes.
# Scripts stay 'self' only (no eval, no inline script).
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' blob:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
