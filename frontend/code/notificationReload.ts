/**
 * ConsoleHost registers the notification list reload.
 * Settings uses it after a messenger notice is stored.
 */

type Reload = () => Promise<void>;

let reload: Reload | null = null;

export const setNotificationReload = (next: Reload | null): void => {
	reload = next;
};

export const reloadNotifications = async (): Promise<void> => {
	if (!reload) {
		return;
	}
	await reload();
};
