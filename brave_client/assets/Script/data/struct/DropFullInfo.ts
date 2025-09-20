import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { Equip } from './Equip';
import { Pet } from './Pet';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**掉落全信息属性枚举*/
export const enum E_DropFullInfo {
	/**可叠加道具*/
	ITEM = 0,
	/**装备*/
	EQUIP = 1,
	/**宠物*/
	PET = 2,
	/**枚举数量*/
	EnumCount = 3
}


/**掉落全信息*/
export class DropFullInfo {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_DROP_FULL_INFO_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_DROP_FULL_INFO_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: DropFullInfo[] = [];

	/**创建入口*/
	public static create(json?: string): DropFullInfo {
		const c = this.POOL.pop() || new DropFullInfo();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**可叠加道具 (uint32, uint32)*/
	protected _item: HashMap<number, number> = null;
	/**装备*/
	protected _equip: HashMap<number, Equip> = null;
	/**宠物*/
	protected _pet: HashMap<number, Pet> = null;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (DropFullInfo.POOL.indexOf(this) === -1) {
			DropFullInfo.POOL.push(this);
		}
	}

	/**设置可叠加道具*/
	public putItem(k: number, v: number): number {
		const ov = this._item.put(k, v);
		return ov || 0;
	}


	/**获取可叠加道具*/
	public getItem(k: number) {
		return this._item.get(k) || 0;
	}


	/**删除可叠加道具*/
	public removeItem(k: number): number {
		const ov = this._item.remove(k);
		return ov || 0;
	}


	/**获取可叠加道具映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getItemKeys(): number[] {
		return this._item.getKeys();
	}


	/**获取可叠加道具映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getItemValues(): number[] {
		return this._item.getValues();
	}


	/**清空可叠加道具映射表*/
	public clearItemMap(): void {
		this._item.clear();
	}


	/**设置装备*/
	public putEquip(k: number, v: Equip): Equip {
		const ov = this._equip.put(k, v);
		return ov;
	}


	/**获取装备*/
	public getEquip(k: number) {
		return this._equip.get(k);
	}


	/**删除装备*/
	public removeEquip(k: number, autoDestroy = false): Equip {
		const ov = this._equip.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取装备映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getEquipKeys(): number[] {
		return this._equip.getKeys();
	}


	/**获取装备映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getEquipValues(): Equip[] {
		return this._equip.getValues();
	}


	/**清空装备映射表*/
	public clearEquipMap(autoDestroy = false): void {
		const ks = this._equip.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removeEquip(ks[i], autoDestroy);
		}
	}


	/**设置宠物*/
	public putPet(k: number, v: Pet): Pet {
		const ov = this._pet.put(k, v);
		return ov;
	}


	/**获取宠物*/
	public getPet(k: number) {
		return this._pet.get(k);
	}


	/**删除宠物*/
	public removePet(k: number, autoDestroy = false): Pet {
		const ov = this._pet.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取宠物映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getPetKeys(): number[] {
		return this._pet.getKeys();
	}


	/**获取宠物映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getPetValues(): Pet[] {
		return this._pet.getValues();
	}


	/**清空宠物映射表*/
	public clearPetMap(autoDestroy = false): void {
		const ks = this._pet.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removePet(ks[i], autoDestroy);
		}
	}



	/**通过枚举获取值*/
	public getV(k: E_DropFullInfo): any {
		switch (k) {
			case E_DropFullInfo.ITEM: return this._item;
			case E_DropFullInfo.EQUIP: return this._equip;
			case E_DropFullInfo.PET: return this._pet;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_DropFullInfo, v: any): void {
		switch (k) {
			case E_DropFullInfo.ITEM: this._item = v; break;
			case E_DropFullInfo.EQUIP: this._equip = v; break;
			case E_DropFullInfo.PET: this._pet = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//可叠加道具
		if (this._item) {
			this._item.clear();
		}
		else {
			this._item = new HashMap<number, number>();
		}
		//装备
		if (this._equip) {
			const list = this._equip.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._equip.clear();
		}
		else {
			this._equip = new HashMap<number, Equip>();
		}
		//宠物
		if (this._pet) {
			const list = this._pet.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._pet.clear();
		}
		else {
			this._pet = new HashMap<number, Pet>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._item.size() > 0) {
			const ks = this._item.getKeys();
			const vs = this._item.getValues();
			json.item = [ks, vs];
		}
		if (this._equip.size() > 0) {
			const ks = this._equip.getKeys();
			const vs = this._equip.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.equip = [ks, list];
		}
		if (this._pet.size() > 0) {
			const ks = this._pet.getKeys();
			const vs = this._pet.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.pet = [ks, list];
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.item) {
			const ks: number[] = json.item[0];
			const vs: number[] = json.item[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._item.setKeyAndValueList(ks, vs);
			}
			else if (json.item.getKeys && json.item.getValues) {	//结构体
				const ks2 = json.item.getKeys();
				const vs2 = json.item.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._item.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		if (json.equip) {
			const ks: number[] = json.equip[0] || (json.equip.getKeys ? json.equip.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.equip[1] || (json.equip.getValues ? json.equip.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._equip.put(ks[i], Equip.create(vs[i]));
				}
			}
		}
		if (json.pet) {
			const ks: number[] = json.pet[0] || (json.pet.getKeys ? json.pet.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.pet[1] || (json.pet.getValues ? json.pet.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._pet.put(ks[i], Pet.create(vs[i]));
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		//可叠加道具
		{
			const ks = this._item.getKeys();
			const vs = this._item.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint32(vs[i]);
			}
		}
		//装备
		{
			const ks = this._equip.getKeys();
			const vs = this._equip.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				vs[i].toBytes(byte);
			}
		}
		//宠物
		{
			const ks = this._pet.getKeys();
			const vs = this._pet.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				vs[i].toBytes(byte);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		//可叠加道具
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint32();
				this._item.put(k, v);
			}
		}
		//装备
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = Equip.create();
				v.fromBytes(byte);
				this._equip.put(k, v);
			}
		}
		//宠物
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = Pet.create();
				v.fromBytes(byte);
				this._pet.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): DropFullInfo {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = DropFullInfo.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = DropFullInfo.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];

			//可叠加道具
			if (idx === E_DropFullInfo.ITEM) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putItem(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			//装备
			if (idx === E_DropFullInfo.EQUIP) {
				const k: number = us[i + 1];
				const ctrl: number = us[i + 2];
				if (ctrl === 0) {
					const oldv = this.removeEquip(k);
					if (oldv) {
						oldv.destroy()
					}
				}
				else if (ctrl === 1) {
					const newv = Equip.create(us[i + 3]);
					const oldv = this.putEquip(k, newv);
					if (oldv) {
						oldv.destroy()
					}
				}
				else {
					const curv = this.getEquip(k);
					if (curv) {
						curv.processUpdate(us[i + 3]);
					}
					else {
						console.error('DropFullInfo Equip is not exist when update! k = ' + k);
					}
				}
				IAsync.dispatch(eventID, idx, k, ctrl);
				i += ctrl === 0 ? 3 : 4;
				continue;
			}

			//宠物
			if (idx === E_DropFullInfo.PET) {
				const k: number = us[i + 1];
				const ctrl: number = us[i + 2];
				if (ctrl === 0) {
					const oldv = this.removePet(k);
					if (oldv) {
						oldv.destroy()
					}
				}
				else if (ctrl === 1) {
					const newv = Pet.create(us[i + 3]);
					const oldv = this.putPet(k, newv);
					if (oldv) {
						oldv.destroy()
					}
				}
				else {
					const curv = this.getPet(k);
					if (curv) {
						curv.processUpdate(us[i + 3]);
					}
					else {
						console.error('DropFullInfo Pet is not exist when update! k = ' + k);
					}
				}
				IAsync.dispatch(eventID, idx, k, ctrl);
				i += ctrl === 0 ? 3 : 4;
				continue;
			}

			console.error('[Struct Data] can not find enum in DropFullInfo with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: DropFullInfo): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//可叠加道具
		{
			const idx = E_DropFullInfo.ITEM;
			const ks1 = this._item.getKeys();
			const ks2 = other._item.getKeys();
			const vs1 = this._item.getValues();
			const vs2 = other._item.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getItem(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getItem(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		//装备
		{
			const idx = E_DropFullInfo.EQUIP;
			const ks1 = this._equip.getKeys();
			const ks2 = other._equip.getKeys();
			const rs = MathUtils.intersectSortedArray(ks1, ks2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getEquip(k);
					const oldv = other.getEquip(k);
					const ui = newv.getCompareInfo(oldv);
					if (ui && ui.length > 0) {
						updates.push(idx, k, 2, ui);
					}
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getEquip(k);
					updates.push(idx, k, 1, newv.stringify(false));
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		//宠物
		{
			const idx = E_DropFullInfo.PET;
			const ks1 = this._pet.getKeys();
			const ks2 = other._pet.getKeys();
			const rs = MathUtils.intersectSortedArray(ks1, ks2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getPet(k);
					const oldv = other.getPet(k);
					const ui = newv.getCompareInfo(oldv);
					if (ui && ui.length > 0) {
						updates.push(idx, k, 2, ui);
					}
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getPet(k);
					updates.push(idx, k, 1, newv.stringify(false));
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(DropFullInfo.TOTAL_EVENT_ID, this.getV(0));
	}

}
