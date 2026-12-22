import { ScrollArea } from "@mantine/core";
import type { ReactNode } from "react";

interface ListScrollProps {
	className?: string;
	/** Caps a list in normal flow. A list that fills the page leaves this unset. */
	maxHeight?: number;
	children: ReactNode;
}

export const ListScroll = ({
	className,
	maxHeight,
	children,
}: ListScrollProps) => {
	if (maxHeight !== undefined) {
		return (
			<ScrollArea.Autosize
				className={className}
				mah={maxHeight}
				type="scroll"
				scrollHideDelay={700}
				scrollbarSize={8}
			>
				{children}
			</ScrollArea.Autosize>
		);
	}
	return (
		<ScrollArea
			className={className}
			type="scroll"
			scrollHideDelay={700}
			scrollbarSize={8}
		>
			{children}
		</ScrollArea>
	);
};
