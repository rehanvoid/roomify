import { CheckCircle2, LoaderCircle, UploadIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useOutletContext } from 'react-router';
import { REDIRECT_DELAY_MS } from '../lib/constants';

type UploadProps = {
    onComplete?: (base64: string) => Promise<boolean | void> | boolean | void;
};

const Upload = ({ onComplete }: UploadProps) => {
    const [file, setFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const { isSignedIn } = useOutletContext<AuthContext>();
    const isSignedInRef = useRef(isSignedIn);
    const redirectTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const fileReader = useRef<FileReader | null>(null);

    isSignedInRef.current = isSignedIn;

    const clearTimers = () => {
        if (redirectTimeout.current !== null) {
            clearTimeout(redirectTimeout.current);
            redirectTimeout.current = null;
        }
    };

    useEffect(() => {
        if (!isSignedIn) {
            clearTimers();
            fileReader.current?.abort();
            setFile(null);
            setProgress(0);
            setError(null);
            setIsDragging(false);
        }
    }, [isSignedIn]);

    useEffect(() => () => {
        clearTimers();
        fileReader.current?.abort();
    }, []);

    const processFile = (selectedFile: File) => {
        if (!isSignedInRef.current) return;

        clearTimers();
        setFile(selectedFile);
        setProgress(0);
        setError(null);

        const reader = new FileReader();
        fileReader.current = reader;

        reader.onload = () => {
            if (!isSignedInRef.current || typeof reader.result !== 'string') return;

            const base64 = reader.result;
            setProgress(100);
            redirectTimeout.current = setTimeout(async () => {
                redirectTimeout.current = null;
                if (!isSignedInRef.current) return;

                try {
                    const completed = await onComplete?.(base64);
                    if (completed === false) {
                        setFile(null);
                        setProgress(0);
                        setError('Upload failed. Please try again.');
                    }
                } catch {
                    setFile(null);
                    setProgress(0);
                    setError('Upload failed. Please try again.');
                }
            }, REDIRECT_DELAY_MS);
        };

        reader.onprogress = (event) => {
            if (event.lengthComputable) {
                setProgress(Math.round((event.loaded / event.total) * 100));
            }
        };

        reader.onerror = () => {
            setFile(null);
            setProgress(0);
            fileReader.current = null;
        };

        reader.readAsDataURL(selectedFile);
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const selectedFile = event.currentTarget.files?.[0];
        event.currentTarget.value = '';

        if (!isSignedInRef.current || !selectedFile) return;
        processFile(selectedFile);
    };

    const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        if (isSignedInRef.current) setIsDragging(true);
    };

    const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragging(false);

        if (!isSignedInRef.current) return;
        const droppedFile = event.dataTransfer.files[0];
        if (droppedFile) processFile(droppedFile);
    };

    return (
        <div className="upload">
            {!file ? (
                <div
                    className={`dropzone ${isDragging ? 'is-dragging' : ''}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                >
                    <input
                        type="file"
                        className="drop-input"
                        accept=".jpg, .jpeg, .png"
                        disabled={!isSignedIn}
                        onChange={handleChange}
                    />

                    <div className="drop-content">
                        <div className="drop-icon">
                            <UploadIcon size={20} />
                        </div>
                        <p>
                            {error ? (
                                <span className="upload-error" role="alert">{error}</span>
                            ) : isSignedIn ? (
                                "Click to upload or just drag and drop"
                            ) : (
                                "Sign in or sign up with Puter to upload"
                            )}
                        </p>
                    </div>
                </div>
            ) : (
                <div className="upload-status">
                    <div className="status-content">
                        <div className="status-icon">
                            {progress === 100 ? (
                                <CheckCircle2 className="check" />
                            ) : (
                                <LoaderCircle className="spinner" />
                            )}
                        </div>

                        <h3>{file?.name}</h3>

                        <div
                            className="progress"
                            role="progressbar"
                            aria-label="Image loading progress"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={progress}
                        >
                            <div className="bar" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="status-text">
                            {progress < 100 ? 'Loading image...' : 'Redirecting...'}
                        </p>
                    </div>   
                </div>
            )}
        </div>
    )
}
export default Upload