<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="theme-color" content="#141b3c">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ config('app.name') }}</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <script>
        window.appConfig = {{ Js::from([
            'currency' => config('app.currency_symbol'),
            'locale' => config('app.number_locale'),
            'timezone' => config('app.timezone'),
            'paymentMethods' => \App\Models\Expense::PAYMENT_METHODS,
        ]) }};
    </script>
    @viteReactRefresh
    @vite('resources/js/main.jsx')
</head>
<body>
    <div id="app"></div>
    <noscript>This app needs JavaScript. Turn it on in your browser settings and reload.</noscript>
</body>
</html>
