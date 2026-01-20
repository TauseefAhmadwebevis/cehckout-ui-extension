import '@shopify/ui-extensions/preact';
import { useEffect, useState } from 'preact/hooks';
import { render } from "preact";
import { useApi, useApplyCartLinesChange, useCartLines } from '@shopify/ui-extensions/checkout/preact';
import { Interface } from 'readline';
import { json } from 'stream/consumers';

// 1. Export the extension
export default async () => {
  render(<Extension />, document.body);
};

interface VariantData {
  title: string;
  availableForSale: boolean;
  price: {
    amount: number;
    currencyCode: string;
  };
  product: {
    title: string;
    featuredImage: {
      url: string;
      altText: string | null;
    } | null;
    media: {
      edges: Array<{
        node: {
          mediaContentType: 'IMAGE' | 'VIDEO' | 'MODEL_3D' | string;
          image?: {
            url: string;
            altText: string | null;
          };
          sources?: Array<{
            url: string;
          }>;
        };
      }>;
    };
  };
}

function Extension() {
  const { query } = useApi();
  const [variantData, setVariantData] = useState<null | VariantData>(null);
  const [selected, setSelected] = useState(false);
  const variantID = 'gid://shopify/ProductVariant/42776997855329';

  useEffect(() => {
    async function getVarinatData() {
      const queryResult = await query<{ node: VariantData }>(`{
          node(id: "${variantID}") {
            ... on ProductVariant {
              id
              title
              availableForSale
              price {
                amount
                currencyCode
              }
              product {
                title
                featuredImage {
                  url
                  altText
                }
                media(first: 10) {
                  edges {
                    node {
                      mediaContentType
                      ... on MediaImage {
                        image {
                          url
                          altText
                        }
                      }
                      ... on Video {
                        sources {
                          url
                        }
                      }
                      ... on Model3d {
                        sources {
                          url
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
        `);
      if (queryResult.data) {
        setVariantData(queryResult.data.node);
      }
    }
    getVarinatData();
  }, []);

  const cartLines = useCartLines();
  const applyCartLineChange = useApplyCartLinesChange();
  useEffect(()=> {
    if(selected) {
      applyCartLineChange({
        type: "addCartLine",
        quantity: 1,
        merchandiseId: variantID
      });
    } else {
      const cartLineID = cartLines.find(
        cartLine => cartLine.merchandise.id === variantID
      )
      if (cartLineID) {
        applyCartLineChange({ 
          type: 'removeCartLine',
          id: `${cartLineID.id}`,
          quantity: 1,
        })
      }
    }
  },[selected])

  if (!shopify.instructions.value.attributes.canUpdateAttributes) {
    return (
      <s-banner heading="checkout-ui-1" tone="auto">
        {shopify.i18n.translate("attributeChangesAreNotSupported")}
      </s-banner>
    );
  }

  return (
    <>
      {!variantData && <s-spinner></s-spinner>}
      {variantData && (
        <>
          <s-stack gap='base'>
            <s-heading>Other Products You May Like:</s-heading>
            <s-clickable onClick={()=> setSelected(!selected)}>
              <s-grid gridTemplateColumns="auto auto 3fr" gap="base" alignItems='center'>
                <s-grid-item>
                  <s-checkbox checked={selected}></s-checkbox>
                </s-grid-item>
                <s-grid-item>
                  <s-product-thumbnail
                    src={variantData?.product.media.edges[0]?.node.image?.url || variantData?.product.featuredImage?.url}
                    alt={variantData?.product.media.edges[0]?.node.image?.altText || 'Product image'}
                  ></s-product-thumbnail>
                </s-grid-item>
                <s-grid-item>
                  <s-grid>
                    <s-heading>{variantData.product.title}</s-heading>
                    <s-text>{variantData.price.amount} {variantData.price.currencyCode}</s-text>
                    <s-text type="small" color="subdued">{variantData.title}</s-text>
                  </s-grid>
                </s-grid-item>
              </s-grid>
            </s-clickable>
          </s-stack>
        </>
      )}
    </>
  );

}