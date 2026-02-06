import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { ShieldCheck, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export default function VerificationFlow({
    type = 'kyc',
    userData = {},
    vendorData = {},
    onSuccess,
    onClose
}) {
    const { toast } = useToast();
    const [step, setStep] = useState('intro'); // intro, processing, success, error
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleVerify = async () => {
        setLoading(true);
        setStep('processing');
        setError(null);

        try {
            const endpoint = type === 'kyc' ? '/api/gatekeeper/kyc' : '/api/gatekeeper/kyb';
            const payload = type === 'kyc' ? userData : vendorData;

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Verification submission failed');
            }

            setStep('success');
            toast({
                title: "Verification Submitted",
                description: `Your ${type.toUpperCase()} request has been sent to the identity platform.`,
            });

            if (onSuccess) onSuccess(data);

        } catch (err) {
            console.error(`[Verification] ${type} failed:`, err);
            setError(err.message);
            setStep('error');
            toast({
                title: "Submission Failed",
                description: err.message,
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className="bg-background border border-border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col">

                {/* Intro Step */}
                {step === 'intro' && (
                    <div className="p-8 text-center">
                        <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <ShieldCheck className="w-8 h-8 text-blue-500" />
                        </div>
                        <h2 className="text-2xl font-bold mb-2">
                            {type === 'kyc' ? 'Verify Your Identity' : 'Verify Your Business'}
                        </h2>
                        <p className="text-muted-foreground mb-8">
                            We'll sync your marketplace {type === 'kyc' ? 'profile' : 'vendor'} details with the Gatekeeper identity platform to secure your account and enable high-volume transactions.
                        </p>

                        <div className="bg-accent/50 rounded-xl p-4 mb-8 text-left space-y-3">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Data to be synced:</h4>
                            {type === 'kyc' ? (
                                <ul className="text-sm space-y-1">
                                    <li>• Legal Name: {userData.full_name}</li>
                                    <li>• Identity Email: {userData.email}</li>
                                    <li>• Phone: {userData.phone || 'Not provided'}</li>
                                    <li>• Address: {userData.city}, {userData.country}</li>
                                </ul>
                            ) : (
                                <ul className="text-sm space-y-1">
                                    <li>• Business Name: {vendorData.name}</li>
                                    <li>• Store Handle: @{vendorData.slug}</li>
                                    <li>• Website: {vendorData.website || 'Not provided'}</li>
                                    <li>• Beneficial Owner ID: {vendorData.owner_id?.substring(0, 8)}...</li>
                                </ul>
                            )}
                        </div>

                        <div className="flex gap-3">
                            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
                            <Button className="flex-1" onClick={handleVerify}>
                                Start Sync <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </div>
                    </div>
                )}

                {/* Processing Step */}
                {step === 'processing' && (
                    <div className="p-12 text-center py-20">
                        <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-6" />
                        <h2 className="text-xl font-bold mb-2">Synchronizing Data</h2>
                        <p className="text-muted-foreground">
                            Establishing secure handshake with Gatekeeper Identity Platform...
                        </p>
                    </div>
                )}

                {/* Success Step */}
                {step === 'success' && (
                    <div className="p-8 text-center pt-12">
                        <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6 animate-in zoom-in duration-500">
                            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                        </div>
                        <h2 className="text-2xl font-bold mb-2">Sync Complete!</h2>
                        <p className="text-muted-foreground mb-8">
                            Your Marketplace identity has been successfully registered in the Gatekeeper database.
                            {type === 'kyb' ? ' Your vendor account is now ready for payouts.' : ' Your limits have been increased.'}
                        </p>
                        <Button className="w-full" onClick={onClose}>Finish</Button>
                    </div>
                )}

                {/* Error Step */}
                {step === 'error' && (
                    <div className="p-8 text-center pt-12">
                        <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <AlertCircle className="w-8 h-8 text-destructive" />
                        </div>
                        <h2 className="text-2xl font-bold mb-2">Sync Failed</h2>
                        <p className="text-destructive font-medium mb-2">{error}</p>
                        <p className="text-muted-foreground mb-8 text-sm">
                            There was an issue communicating with the identity server. Please try again later.
                        </p>
                        <div className="flex gap-3">
                            <Button variant="outline" className="flex-1" onClick={onClose}>Close</Button>
                            <Button className="flex-1 bg-destructive hover:bg-destructive/90" onClick={handleVerify}>Retry</Button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}
