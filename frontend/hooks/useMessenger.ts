import { useEffect, useState } from "react";
import {
	type MessengerSnapshot,
	readMessengerSnapshot,
	subscribeMessenger,
} from "../code/messengerStore.ts";

export const useMessenger = (): MessengerSnapshot => {
	const [snapshot, setSnapshot] = useState(readMessengerSnapshot);

	useEffect(() => {
		return subscribeMessenger(setSnapshot);
	}, []);

	return snapshot;
};
