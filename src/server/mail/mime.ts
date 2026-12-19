// RFC 2047 / MIME helpers for the Cloudflare send_email binding, which
// requires a raw MIME string.

export function utf8ToBase64(value: string): string {
	const bytes = new TextEncoder().encode(value);
	let binary = "";
	for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
	return btoa(binary);
}

export function encodeHeader(value: string): string {
	return `=?UTF-8?B?${utf8ToBase64(value)}?=`;
}

export function buildMime(options: {
	from: string;
	to: string;
	subject: string;
	text: string;
	html?: string;
}): string {
	const boundary = "----=_cf_mail_" + crypto.randomUUID().replaceAll("-", "");
	const headers =
		`From: ${encodeHeader("Cloudflare SaaS Stack")} <${options.from}>\r\n` +
		`To: ${options.to}\r\n` +
		`Subject: ${encodeHeader(options.subject)}\r\n` +
		`MIME-Version: 1.0\r\n`;

	if (!options.html) {
		return (
			headers +
			`Content-Type: text/plain; charset=UTF-8\r\n` +
			`Content-Transfer-Encoding: 8bit\r\n\r\n` +
			options.text
		);
	}

	return (
		headers +
		`Content-Type: multipart/alternative; boundary="${boundary}"\r\n\r\n` +
		`--${boundary}\r\n` +
		`Content-Type: text/plain; charset=UTF-8\r\n` +
		`Content-Transfer-Encoding: 8bit\r\n\r\n` +
		options.text +
		`\r\n--${boundary}\r\n` +
		`Content-Type: text/html; charset=UTF-8\r\n` +
		`Content-Transfer-Encoding: 8bit\r\n\r\n` +
		options.html +
		`\r\n--${boundary}--`
	);
}
