interface WebView2 {
    postMessage(message: unknown): void
    postMessageWithAdditionalObjects(message: unknown, files: FileList): void
    addEventListener(msg: string, onEvent: (evt: Message)=>void)
}

interface Chrome {
    webview: WebView2
}

declare const chrome: Chrome