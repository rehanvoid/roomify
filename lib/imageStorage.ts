const DATABASE_NAME = "roomify";
const IMAGE_STORE_NAME = "uploaded-images";

function openImageDatabase(): Promise<IDBDatabase> {
    if (typeof indexedDB === "undefined") {
        return Promise.reject(new Error("IndexedDB is not available in this environment."));
    }

    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DATABASE_NAME, 1);

        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(IMAGE_STORE_NAME)) {
                request.result.createObjectStore(IMAGE_STORE_NAME);
            }
        };

        request.onsuccess = () => {
            request.result.onversionchange = () => request.result.close();
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error ?? new Error("Unable to open image storage."));
        };
    });
}

export async function saveUploadedImage(id: string, image: string): Promise<void> {
    const database = await openImageDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(IMAGE_STORE_NAME, "readwrite");
        transaction.oncomplete = () => {
            database.close();
            resolve();
        };
        transaction.onerror = () => {
            database.close();
            reject(transaction.error ?? new Error("Unable to save the uploaded image."));
        };
        transaction.onabort = () => {
            database.close();
            reject(transaction.error ?? new Error("Saving the uploaded image was aborted."));
        };

        try {
            transaction.objectStore(IMAGE_STORE_NAME).put(image, id);
        } catch (error) {
            database.close();
            reject(error);
        }
    });
}

export async function getUploadedImage(id: string): Promise<string | null> {
    const database = await openImageDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(IMAGE_STORE_NAME, "readonly");
        const request = transaction.objectStore(IMAGE_STORE_NAME).get(id);
        let image: string | null = null;

        request.onsuccess = () => {
            image = typeof request.result === "string" ? request.result : null;
        };
        transaction.oncomplete = () => {
            database.close();
            resolve(image);
        };
        transaction.onerror = () => {
            database.close();
            reject(transaction.error ?? new Error("Unable to retrieve the uploaded image."));
        };
        transaction.onabort = () => {
            database.close();
            reject(transaction.error ?? new Error("Retrieving the uploaded image was aborted."));
        };
    });
}