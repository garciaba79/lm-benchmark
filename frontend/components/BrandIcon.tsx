interface BrandIconProps {
	className?: string;
}

export const BrandIcon = ({ className }: BrandIconProps) => {
	return (
		<svg
			className={className}
			viewBox="0 0 24 24"
			fill="none"
			aria-hidden="true"
		>
			<path
				d="M12 2L20.5 7V17L12 22L3.5 17V7L12 2Z"
				fill="currentColor"
				fillOpacity="0.14"
				stroke="currentColor"
				strokeWidth="1.65"
				strokeLinejoin="round"
			/>
			<path
				d="M12 22V12M12 12L20.5 7M12 12L3.5 7"
				stroke="currentColor"
				strokeWidth="1.65"
				strokeLinejoin="round"
			/>
		</svg>
	);
};
