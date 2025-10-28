import fs from "fs";
import bcrypt from "bcrypt";

export function verifyCheckDirectoryExists(): void {
	// Add directory paths to check (and create if they don't exist)
	const pathsToCheck = [
		process.env.PATH_PROJECT_RESOURCES,
	].filter((path): path is string => typeof path === "string");

	pathsToCheck.forEach((dirPath) => {
		if (!fs.existsSync(dirPath)) {
			fs.mkdirSync(dirPath, { recursive: true });
			console.log(`Created directory: ${dirPath}`);
		}
	});
}

ß