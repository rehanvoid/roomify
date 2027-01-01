import puter from "@heyputer/puter.js";
import {
    getOrCreateHostingConfig,
    uploadImageToHosting,
    uploadImageToPrivateStorage,
} from "./puter.hosting";
import { isHostedUrl } from "./utils";

const readPrivateImage = async (path: string): Promise<string> => {
    const blob = await puter.fs.read(path);

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") resolve(reader.result);
            else reject(new Error("Could not read private image"));
        };
        reader.onerror = () => reject(reader.error ?? new Error("Could not read private image"));
        reader.readAsDataURL(blob);
    });
};

const hydrateProject = async (project: DesignItem): Promise<DesignItem | null> => {
    if (project.isPublic !== false) return project;
    if (!project.sourcePath) return null;

    try {
        const sourceImage = await readPrivateImage(project.sourcePath);
        return {
            ...project,
            sourceImage,
            renderedImage: project.renderedPath
                ? await readPrivateImage(project.renderedPath).catch(() => undefined)
                : undefined,
        };
    } catch (error) {
        console.warn("Failed to load private project images", error);
        return null;
    }
};

export const signIn = async () => await puter.auth.signIn();

export const signOut = () => puter.auth.signOut();

export const getCurrentUser = async () => {
    try {
        return await puter.auth.getUser();
    } catch {
        return null;
    }
};

export const getProjects = async (): Promise<DesignItem[]> => {
    if (!await getCurrentUser()) return [];

    try {
        const projects = await puter.kv.list<DesignItem>("project:", true);
        const hydratedProjects = await Promise.all(
            projects.map(({ value }) => hydrateProject(value)),
        );
        return hydratedProjects
            .filter((project): project is DesignItem => project !== null)
            .sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
        console.error("Failed to load projects", error);
        return [];
    }
};

export const getProject = async (id: string): Promise<DesignItem | null> => {
    if (!await getCurrentUser()) return null;

    try {
        const project = await puter.kv.get<DesignItem>(`project:${id}`);
        return project ? await hydrateProject(project) : null;
    } catch (error) {
        console.error("Failed to load project", error);
        return null;
    }
};

export const createProject = async ({ item, visibility }: CreateProjectParams):
 Promise<DesignItem | null | undefined> => {
    const projectId = item.id;
    const isPublic = visibility === undefined ? item.isPublic ?? true : visibility === "public";

    const hosting = isPublic ? await getOrCreateHostingConfig() : null;

    const hostedSource = isPublic && projectId ?
        await uploadImageToHosting({ hosting, url: item.sourceImage, projectId, label: 'source', }) : null;

    const hostedRendered = isPublic && projectId && item.renderedImage ?
        await uploadImageToHosting({ hosting, url: item.renderedImage, projectId, label: 'rendered', }) : null;

    const privateSourcePath = !isPublic && projectId
        ? await uploadImageToPrivateStorage({ url: item.sourceImage, projectId, label: "source" })
        : null;
    const privateRenderedPath = !isPublic && projectId && item.renderedImage
        ? await uploadImageToPrivateStorage({ url: item.renderedImage, projectId, label: "rendered" })
        : null;

    let resolvedSource = "";
    try {
        resolvedSource = isPublic
            ? hostedSource?.url || (isHostedUrl(item.sourceImage) ? item.sourceImage : "")
            : privateSourcePath ? await readPrivateImage(privateSourcePath) : "";
    } catch (error) {
        console.warn("Failed to read stored source image", error);
    }

    if (!resolvedSource) {
        console.warn('Failed to store source image, skipping save.');
        return null;
    }

    const privateRenderedImage = privateRenderedPath
        ? await readPrivateImage(privateRenderedPath).catch(() => undefined)
        : undefined;
    const resolvedRendered = isPublic
        ? hostedRendered?.url || (item.renderedImage && isHostedUrl(item.renderedImage)
            ? item.renderedImage
            : undefined)
        : privateRenderedImage;

    const {
        sourcePath: _sourcePath,
        renderedPath: _renderedPath,
        publicPath: _publicPath,
        ...rest
    } = item;

    const payload = {
        ...rest,
        sourceImage: isPublic ? resolvedSource : "",
        renderedImage: isPublic ? resolvedRendered : undefined,
        ...(!isPublic && privateSourcePath ? {
            sourcePath: privateSourcePath,
            renderedPath: privateRenderedImage ? privateRenderedPath : null,
        } : {}),
        isPublic,
    }

    try {
        await puter.kv.set(`project:${projectId}`, payload);
        return isPublic
            ? payload
            : { ...payload, sourceImage: resolvedSource, renderedImage: resolvedRendered };
    } catch (e) {
        console.log('Failed to save project', e);
        return null;
    }
 }  