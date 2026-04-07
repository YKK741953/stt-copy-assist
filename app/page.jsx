import MainPage from '../components/mainPage'

export const metadata = {
    title: 'STT Copy Assist',
    description: 'A speech-to-text web app optimized for quick copy and paste workflows.',
}

export const viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
    minimumScale: 1,
    userScalable: false,
}

export default function Page() {
    return <MainPage />;
}
