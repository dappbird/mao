import { Byte } from "../io/Byte";
import { Loader } from "../io/Loader";
import { HashMap } from "../struct/HashMap";
import { ApiUtils } from "../utils/ApiUtils";
import { StringUtils } from "../utils/StringUtils";

/**大图图片(不超过2048*2048)*/
export abstract class BigImage {
    /**图片类型，0-png,1-jpg,-1-未知，调用 isExist/getDefaultSize 后会赋值 */
    public static ImageType = 0;

    /**大图前缀 */
    public static bigImageUrlPrev = ApiUtils.BigImgVersion + 'bg/';
    /**图片大小 */
    private static bigImageSizeMap = new HashMap<string, cc.Size>();

    /**使用到加载中资源的节点 */
    private static useInLoadingAssetNodes = new HashMap<string, cc.Node[]>();


    /**初始化 */
    public static init(): void {
        const sizesMap = this.bigImageSizeMap;
        if (sizesMap.size() > 0) {
            return;
        }

        //载入图片大小信息               
        Loader.load(BigImage.bigImageUrlPrev + 'imgsizes.bin', (data: any) => {
            if (!data) {
                return;
            }

            const byte = new Byte(data);
            const sizeCount = byte.readInt16();

            for (let i = 0; i < sizeCount; i++) {
                const w = byte.readInt16();
                const h = byte.readInt16();
                const count = byte.readInt16();
                const sizeInfo = cc.size(w, h);

                for (let j = 0; j < count; j++) {
                    const url = byte.readString();
                    if (url !== '') {
                        sizesMap.put(BigImage.getFullUrl(url), sizeInfo);
                    }
                }
            }
        });
    }

    /**设置默认大小 */
    public static setDefaultSize(bg: cc.Node, url: string): void {
        url = this.getFullUrl(url);
        const size = this.bigImageSizeMap.get(url);
        if (size) {
            bg.width = size.width;
            bg.height = size.height;
        }
    }

    /**默认精灵大小存储位置 */
    private static defaultBigImageSize = cc.size(0, 0);

    /**获取大小 */
    public static getDefaultSize(url: string, size?: cc.Size | number): cc.Size {
        if (size !== undefined && !(size instanceof cc.Size)) {
            size = this.defaultBigImageSize;
        }
        else {
            size = (size as cc.Size) || cc.size(0, 0);
        }

        url = this.getFullUrl(url);

        this.ImageType = -1;

        //默认
        let config = this.bigImageSizeMap.get(url);
        if (config) {
            this.ImageType = url.indexOf('.png') >= 0 ? 0 : 1;
        }

        //后缀补齐
        if (!config
            && !StringUtils.endsWith(url, '.png')
            && !StringUtils.endsWith(url, '.jpg')) {

            config = this.bigImageSizeMap.get(url + '.png');
            if (config) {
                this.ImageType = 0;
            }
            else {
                config = this.bigImageSizeMap.get(url + '.jpg');
                if (config) {
                    this.ImageType = 1;
                }
            }
        }

        if (config) {
            size.width = config.width;
            size.height = config.height;
        }
        else {
            size.width = 0;
            size.height = 0;
        }
        return size;
    }

    /**是否是大图 */
    public static isExist(url: string): boolean {
        if (!url) {
            return false;
        }
        const size = this.getDefaultSize(url, 0);
        return size.width > 0 && size.height > 0;
    }

    /**获取全路径 */
    public static getFullUrl(url: string): string {
        if (url.indexOf('bg/') === -1) {
            url = 'bg/' + url;
        }
        if (ApiUtils.BigImgVersion.length > 0 && url.indexOf(ApiUtils.BigImgVersion) === -1) {
            url = ApiUtils.BigImgVersion + url;
        }
        if (url.indexOf(ApiUtils.ResURL) === -1) {
            url = ApiUtils.ResURL + url;
        }
        return url;
    }

    
    /**预加载 */
    public static preload(url: string, callback?: (success: boolean) => void): cc.SpriteFrame {
        url = this.getFullUrl(url);
        let spriteFrame = Loader.getRes(url) as cc.SpriteFrame;
        if (!spriteFrame) {
            const size = BigImage.getDefaultSize(url, 0);
            spriteFrame = new cc.SpriteFrame();
            spriteFrame.setOriginalSize(size);
            Loader.addLoadedRes(url, spriteFrame);

            (spriteFrame as any)._mygame_loading_url_ = url;

            const myself = this;
            Loader.load(url, (r: any, success: boolean) => {
                //统一转换为SpriteFrame
                if (r && r instanceof cc.Texture2D) {
                    let sizeList: cc.Size[];
                    const nodeList = myself.useInLoadingAssetNodes.get(url);
                    if (nodeList) {
                        sizeList = [];
                        for (let i = 0, len = nodeList.length; i < len; i++) {
                            let removed = ApiUtils.isDestroyed(nodeList[i]);
                            if (!removed) {
                                const ccSprite = nodeList[i].getComponent(cc.Sprite);
                                removed = !ccSprite || ccSprite.spriteFrame !== spriteFrame;
                            }
                            if (removed) {
                                i--;
                                nodeList.splice(i, 1);
                            }
                            else {
                                sizeList.push(nodeList[i].getContentSize());
                            }
                        }
                    }

                    //会造成使用的NODE width height变化
                    spriteFrame.setTexture(r);

                    if (nodeList) {
                        myself.useInLoadingAssetNodes.remove(url);
                        for (let i = 0, len = nodeList.length; i < len; i++) {
                            nodeList[i].width = sizeList[i].width;
                            nodeList[i].height = sizeList[i].height;
                        }
                    }
                }
                if (callback) {
                    callback(success);
                }
            }, cc.Texture2D);
        }
        return spriteFrame;
    }

    /**
     * 添加使用加载中资源的节点
     * @param SpriteFrame 
     * @param node 
     */
    public static addLoadingUseLink(spriteFrame: cc.SpriteFrame, node: cc.Node): void {
        if (!spriteFrame || !node || ApiUtils.isDestroyed(node)) {
            return;
        }
        const url = (spriteFrame as any)._mygame_loading_url_;
        if (!url) {
            return;
        }
        let list = this.useInLoadingAssetNodes.get(url);
        if (!list) {
            list = [];
            this.useInLoadingAssetNodes.put(url, list);
        }
        list.push(node);
    }
}