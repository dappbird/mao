import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDPayItemFree {
	/**id*/
	id,
	/**价格产品id*/
	itemId,
	/**钻石数量*/
	costNum,
	/**特权卡标识索引*/
	svrCardIndex,

	/**枚举数量*/
	EnumCount
}



export class CDPayItemFree{
	/**id*/
	public id: number;
	/**价格产品id*/
	public itemId: number;
	/**钻石数量*/
	public costNum: number;
	/**特权卡标识索引*/
	public svrCardIndex: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDPayItemFree.id: return this.id;
			case E_CDPayItemFree.itemId: return this.itemId;
			case E_CDPayItemFree.costNum: return this.costNum;
			case E_CDPayItemFree.svrCardIndex: return this.svrCardIndex;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDPayItemFree.id: this.id = v; break;
			case E_CDPayItemFree.itemId: this.itemId = v; break;
			case E_CDPayItemFree.costNum: this.costNum = v; break;
			case E_CDPayItemFree.svrCardIndex: this.svrCardIndex = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDPayItemFree> = new HashMap<number, CDPayItemFree>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDPayItemFree[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDPayItemFree();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].itemId = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].costNum = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].svrCardIndex = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDPayItemFree{
		return this.datas ? this.datas.get(id) : null;
	}
}
