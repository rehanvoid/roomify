import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { getUploadedImage } from "../lib/imageStorage";

const VisualizerId = () => {
    const { id } = useParams();
    const [image, setImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);

    useEffect(() => {
        let isActive = true;
        setImage(null);
        setIsLoading(true);
        setLoadFailed(false);

        if (!id) {
            setIsLoading(false);
            return () => {
                isActive = false;
            };
        }

        getUploadedImage(id)
            .then((storedImage) => {
                if (isActive) setImage(storedImage);
            })
            .catch(() => {
                if (isActive) setLoadFailed(true);
            })
            .finally(() => {
                if (isActive) setIsLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, [id]);

    return (
        <div>
            {isLoading ? (
                <p>Loading uploaded image...</p>
            ) : image ? (
                <img src={image} alt="Uploaded floor plan" />
            ) : (
                <p>{loadFailed ? "Unable to load the uploaded image." : "No uploaded image found for this project."}</p>
            )}
        </div>
    )
}

export default VisualizerId