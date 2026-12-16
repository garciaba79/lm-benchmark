import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type PinRef, pinLimit } from "shared/types";
import type { PinChip } from "../hooks/usePins.ts";
import classes from "./PinBar.module.css";

interface PinBarProps {
	pins: PinChip[];
	ready: boolean;
	onOpen: (ref: PinRef) => void;
	onUnpin: (ref: PinRef) => void;
	onClear: () => void;
}

export const PinBar = ({
	pins,
	ready,
	onOpen,
	onUnpin,
	onClear,
}: PinBarProps) => {
	const { t } = useTranslation();

	return (
		<section className={classes.bar} aria-label={t("pins.label")}>
			<div className={classes.meta}>
				<div className={classes.heading}>
					<span>{t("pins.heading")}</span>
					<span className={classes.count}>
						{t("pins.count", { count: pins.length, max: pinLimit })}
					</span>
				</div>
				<button
					type="button"
					className={classes.clear}
					disabled={!ready || pins.length === 0}
					onClick={onClear}
				>
					{t("pins.clear")}
				</button>
			</div>
			{pins.length > 0 ? (
				<ul className={classes.list}>
					{pins.map((pin) => (
						<PinChipButton
							key={pin.refKey}
							pin={pin}
							onOpen={onOpen}
							onUnpin={onUnpin}
						/>
					))}
				</ul>
			) : null}
			{ready && pins.length === 0 ? (
				<p className={classes.empty}>{t("pins.empty")}</p>
			) : null}
		</section>
	);
};

interface PinChipButtonProps {
	pin: PinChip;
	onOpen: (ref: PinRef) => void;
	onUnpin: (ref: PinRef) => void;
}

const PinChipButton = ({ pin, onOpen, onUnpin }: PinChipButtonProps) => {
	const { t } = useTranslation();
	const chipClass = pin.active
		? `${classes.chip} ${classes.chipActive}`
		: classes.chip;

	const handleOpen = (): void => {
		onOpen(pin.ref);
	};

	const handleUnpin = (): void => {
		onUnpin(pin.ref);
	};

	return (
		<li className={chipClass}>
			<button
				type="button"
				className={classes.open}
				aria-pressed={pin.active}
				onClick={handleOpen}
			>
				{pin.label}
			</button>
			<button
				type="button"
				className={classes.unpin}
				aria-label={t("pins.unpinNamed", { name: pin.label })}
				onClick={handleUnpin}
			>
				<X size={12} strokeWidth={1.65} aria-hidden />
			</button>
		</li>
	);
};
