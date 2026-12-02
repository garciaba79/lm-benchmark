import { Title } from "@mantine/core";
import { Route, Routes } from "react-router-dom";
import classes from "./App.module.css";

export default function App() {
	return (
		<Routes>
			<Route
				path="/"
				element={
					<main>
						<Title order={1} className={classes.heading}>
							The app is running
						</Title>
					</main>
				}
			/>
		</Routes>
	);
}
