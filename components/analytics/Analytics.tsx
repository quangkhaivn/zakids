import Script from "next/script";

/**
 * Mã đo lường GA4 và Meta Pixel, bật bằng biến môi trường:
 *   NEXT_PUBLIC_GA4_ID=G-XXXXXXXXXX
 *   NEXT_PUBLIC_FB_PIXEL_ID=123456789012345
 * Để trống thì không tải script nào. Giá trị được kiểm tra định dạng trước
 * khi chèn vào script để một lỗi gõ nhầm không thành mã chạy trên trang.
 */
export default function Analytics() {
  const ga4 = process.env.NEXT_PUBLIC_GA4_ID?.trim();
  const pixel = process.env.NEXT_PUBLIC_FB_PIXEL_ID?.trim();
  const gaOk = ga4 && /^G-[A-Z0-9]{4,20}$/.test(ga4);
  const pixelOk = pixel && /^\d{6,20}$/.test(pixel);

  return (
    <>
      {gaOk && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${ga4}');`}
          </Script>
        </>
      )}
      {pixelOk && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}
