import { MyImage } from './MyImage';

/**九宫格 */
export class Image9 extends MyImage {

    constructor(url: string, width?: number, height?: number) {
        super(url);
        this.set9ggMode();
        this.width = width || MyImage.getSpriteSize(url, 0) as number || 2;
        this.height = height || MyImage.getSpriteSize(url, 1) as number || 2;
    }
}