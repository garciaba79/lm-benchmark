import type { ReactNode } from "react";
import classes from "./Console.module.css";

type Block = { type: "code"; text: string } | { type: "prose"; text: string };

export const MarkdownText = ({ source }: { source: string }) => {
	const blocks = splitFences(source);
	let cursor = 0;
	return (
		<div className={classes.markdown}>
			{blocks.map((block) => {
				const key = `${block.type}-${cursor}`;
				cursor += block.text.length + 1;
				return block.type === "code" ? (
					<pre key={key} className={classes.code}>
						{block.text}
					</pre>
				) : (
					<div key={key}>{renderProse(block.text, cursor)}</div>
				);
			})}
		</div>
	);
};

export const JsonText = ({ source }: { source: string }) => {
	let pretty = source;
	try {
		pretty = JSON.stringify(JSON.parse(source), null, 2);
	} catch {
		pretty = source;
	}
	return <pre className={classes.code}>{pretty}</pre>;
};

const splitFences = (source: string): Block[] => {
	const blocks: Block[] = [];
	const parts = source.split("```");
	for (let index = 0; index < parts.length; index += 1) {
		const part = parts[index] ?? "";
		if (index % 2 === 1) {
			const newline = part.indexOf("\n");
			const text = newline === -1 ? part : part.slice(newline + 1);
			blocks.push({ type: "code", text: text.replace(/\n$/, "") });
			continue;
		}
		if (part.trim()) {
			blocks.push({ type: "prose", text: part });
		}
	}
	return blocks.length > 0 ? blocks : [{ type: "prose", text: source }];
};

const renderProse = (source: string, origin: number): ReactNode[] => {
	const paragraphs = source.split(/\n{2,}/);
	let cursor = origin;
	return paragraphs.map((paragraph) => {
		const key = `p-${cursor}`;
		cursor += paragraph.length + 2;
		return (
			<p key={key} className={classes.paragraph}>
				{renderInline(paragraph)}
			</p>
		);
	});
};

const renderInline = (source: string): ReactNode[] => {
	const nodes: ReactNode[] = [];
	const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
	let last = 0;
	let match = pattern.exec(source);
	let key = 0;
	while (match) {
		if (match.index > last) {
			nodes.push(source.slice(last, match.index));
		}
		const token = match[0];
		if (token.startsWith("`")) {
			nodes.push(
				<code key={key} className={classes.inlineCode}>
					{token.slice(1, -1)}
				</code>,
			);
		} else {
			nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
		}
		key += 1;
		last = match.index + token.length;
		match = pattern.exec(source);
	}
	if (last < source.length) {
		nodes.push(source.slice(last));
	}
	return nodes;
};
