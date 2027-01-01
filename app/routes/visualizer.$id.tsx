import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router";
import { getProject } from "../../lib/puter.action";

const VisualizerId = () => {
    const location = useLocation();
    const { id } = useParams();
    const navigationState = location.state as VisualizerLocationState | null;
    const [project, setProject] = useState<DesignItem | null>(null);
    const [isLoading, setIsLoading] = useState(!navigationState);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (navigationState) {
            setProject(null);
            setError(null);
            setIsLoading(false);
            return;
        }

        setProject(null);
        setError(null);
        setIsLoading(true);

        if (!id) {
            setError("A project ID is required.");
            setIsLoading(false);
            return;
        }

        let isMounted = true;
        getProject(id)
            .then((savedProject) => {
                if (!isMounted) return;
                if (!savedProject) {
                    setError("Project not found or you don't have access to it.");
                    return;
                }
                setProject(savedProject);
            })
            .catch(() => {
                if (isMounted) setError("Unable to load this project. Please try again.");
            })
            .finally(() => {
                if (isMounted) setIsLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [id, navigationState]);

    if (isLoading) {
        return <section aria-busy="true"><p role="status">Loading project...</p></section>;
    }

    if (error) {
        return <section><h1>Project unavailable</h1><p role="alert">{error}</p></section>;
    }

    const initialImage = navigationState?.initialImage ?? project?.sourceImage;
    const name = navigationState?.name ?? project?.name;

    return (
        <section>
            <h1>{name || 'Untitled Project'}</h1>

            <div className="visualizer">
                {initialImage && (
                    <div className="image-container">
                        <h2>Source Image</h2>
                        <img src={initialImage} alt="source" />
                    </div>
                )}
            </div>
        </section>
    )
}

export default VisualizerId 