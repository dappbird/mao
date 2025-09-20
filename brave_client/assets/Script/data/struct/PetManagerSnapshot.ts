import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { Pet } from './Pet';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**宠物管理属性枚举*/
export const enum E_PetManagerSnapshot {
	/**出战宠物，特殊不一样*/
	FIGHTING_PET = 0,
	/**枚举数量*/
	EnumCount = 1
}


/**宠物管理*/
export class PetManagerSnapshot {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_PET_MANAGER_SNAPSHOT_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_PET_MANAGER_SNAPSHOT_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: PetManagerSnapshot[] = [];

	/**创建入口*/
	public static create(json?: string): PetManagerSnapshot {
		const c = this.POOL.pop() || new PetManagerSnapshot();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**出战宠物，特殊不一样*/
	protected _fightingPet: HashMap<number, Pet> = null;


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
		if (PetManagerSnapshot.POOL.indexOf(this) === -1) {
			PetManagerSnapshot.POOL.push(this);
		}
	}

	/**设置出战宠物，特殊不一样*/
	public putFightingPet(k: number, v: Pet): Pet {
		const ov = this._fightingPet.put(k, v);
		return ov;
	}


	/**获取出战宠物，特殊不一样*/
	public getFightingPet(k: number) {
		return this._fightingPet.get(k);
	}


	/**删除出战宠物，特殊不一样*/
	public removeFightingPet(k: number, autoDestroy = false): Pet {
		const ov = this._fightingPet.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取出战宠物，特殊不一样映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getFightingPetKeys(): number[] {
		return this._fightingPet.getKeys();
	}


	/**获取出战宠物，特殊不一样映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getFightingPetValues(): Pet[] {
		return this._fightingPet.getValues();
	}


	/**清空出战宠物，特殊不一样映射表*/
	public clearFightingPetMap(autoDestroy = false): void {
		const ks = this._fightingPet.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removeFightingPet(ks[i], autoDestroy);
		}
	}



	/**通过枚举获取值*/
	public getV(k: E_PetManagerSnapshot): any {
		switch (k) {
			case E_PetManagerSnapshot.FIGHTING_PET: return this._fightingPet;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_PetManagerSnapshot, v: any): void {
		switch (k) {
			case E_PetManagerSnapshot.FIGHTING_PET: this._fightingPet = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//出战宠物，特殊不一样
		if (this._fightingPet) {
			const list = this._fightingPet.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._fightingPet.clear();
		}
		else {
			this._fightingPet = new HashMap<number, Pet>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._fightingPet.size() > 0) {
			const ks = this._fightingPet.getKeys();
			const vs = this._fightingPet.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.fightingPet = [ks, list];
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
		if (json.fightingPet) {
			const ks: number[] = json.fightingPet[0] || (json.fightingPet.getKeys ? json.fightingPet.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.fightingPet[1] || (json.fightingPet.getValues ? json.fightingPet.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._fightingPet.put(ks[i], Pet.create(vs[i]));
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
		//出战宠物，特殊不一样
		{
			const ks = this._fightingPet.getKeys();
			const vs = this._fightingPet.getValues();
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
		//出战宠物，特殊不一样
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = Pet.create();
				v.fromBytes(byte);
				this._fightingPet.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): PetManagerSnapshot {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = PetManagerSnapshot.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = PetManagerSnapshot.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];

			//出战宠物，特殊不一样
			if (idx === E_PetManagerSnapshot.FIGHTING_PET) {
				const k: number = us[i + 1];
				const ctrl: number = us[i + 2];
				if (ctrl === 0) {
					const oldv = this.removeFightingPet(k);
					if (oldv) {
						oldv.destroy()
					}
				}
				else if (ctrl === 1) {
					const newv = Pet.create(us[i + 3]);
					const oldv = this.putFightingPet(k, newv);
					if (oldv) {
						oldv.destroy()
					}
				}
				else {
					const curv = this.getFightingPet(k);
					if (curv) {
						curv.processUpdate(us[i + 3]);
					}
					else {
						console.error('PetManagerSnapshot Pet is not exist when update! k = ' + k);
					}
				}
				IAsync.dispatch(eventID, idx, k, ctrl);
				i += ctrl === 0 ? 3 : 4;
				continue;
			}

			console.error('[Struct Data] can not find enum in PetManagerSnapshot with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: PetManagerSnapshot): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//出战宠物，特殊不一样
		{
			const idx = E_PetManagerSnapshot.FIGHTING_PET;
			const ks1 = this._fightingPet.getKeys();
			const ks2 = other._fightingPet.getKeys();
			const rs = MathUtils.intersectSortedArray(ks1, ks2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getFightingPet(k);
					const oldv = other.getFightingPet(k);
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
					const newv = this.getFightingPet(k);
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
		IAsync.dispatch(PetManagerSnapshot.TOTAL_EVENT_ID, this.getV(0));
	}

}
