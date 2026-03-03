'use strict';
// Chemin AJAX dynamique — s'adapte automatiquement au nom du dossier sur le serveur
const AJAX = (function(){
    var parts = window.location.pathname.split('/');
    // parts[0]='', parts[1]='nom_dossier', parts[2]='index.php' ou ''
    var folder = parts[1] || '';
    return (folder ? '/' + folder : '') + '/pages/ajax.php';
})();

function escH(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function v(val){ return escH(val||''); }
function today(){ return new Date().toISOString().split('T')[0]; }
function etoiles(n){ var nb=Math.max(1,Math.min(5,parseInt(n)||1)); return '\u2B50'.repeat(nb); }

const ETAT_COLORS={'Libre':'#16a34a','Reservee':'#dc2626','Fermee pour Travaux':'#d97706','Hors Service':'#6b7280','Confirme':'#16a34a','Non Confirme':'#f59e0b','Annule':'#dc2626','Reporte':'#0891b2'};
const ETAT_LABELS={'Libre':'Libre','Reservee':'R\u00e9serv\u00e9e','Fermee pour Travaux':'Ferm\u00e9e Travaux','Hors Service':'Hors Service','Confirme':'Confirm\u00e9','Non Confirme':'Non Confirm\u00e9','Annule':'Annul\u00e9','Reporte':'Report\u00e9'};
const TC_COLORS={'Prospect':'#f59e0b','Client':'#16a34a','Partenaire':'#2563eb'};

function fmt(v){return parseFloat(v||0).toLocaleString('fr-FR',{minimumFractionDigits:0,maximumFractionDigits:0});}
function etatBadge(val){ return '<span class="status-badge" style="background:'+(ETAT_COLORS[val]||'#6c757d')+'">'+(ETAT_LABELS[val]||val)+'</span>'; }
function tcBadge(val){ return '<span class="status-badge" style="background:'+(TC_COLORS[val]||'#6c757d')+'">'+(val||'')+'</span>'; }
function fjBadge(val){ return '<span style="background:#f1f5f9;color:#475569;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:600">'+v(val)+'</span>'; }


// ==================== LOGO IMPRESSION ====================
var LOGO_DATA_URL = localStorage.getItem('kommando_logo') || '';
var SOCIETE_NOM   = localStorage.getItem('kommando_societe') || 'Kommando';

function saveLogo(dataUrl, societe) {
    LOGO_DATA_URL = dataUrl || '';
    SOCIETE_NOM   = societe  || 'Kommando';
    localStorage.setItem('kommando_logo', LOGO_DATA_URL);
    localStorage.setItem('kommando_societe', SOCIETE_NOM);
}

function loadProfilPage(){
    // Restaurer les valeurs sauvegardées dans les champs du profil
    var nom = SOCIETE_NOM || '';
    var $inp = $('#input-societe-nom');
    if($inp.length){
        $inp.val(nom);
        previewSociete(nom);
    }
    if(LOGO_DATA_URL){
        showLogoPreview(LOGO_DATA_URL);
        $('#btn-remove-logo').show();
    } else {
        clearLogoPreview();
        $('#btn-remove-logo').hide();
    }
    $('#logo-save-msg').hide();
}

function previewSociete(val){
    var nom = val || 'Kommando';
    $('#preview-societe-nom').text(nom);
    // Mettre à jour l'initiale du placeholder
    var initial = nom.charAt(0).toUpperCase() || 'G';
    $('#logo-placeholder-initial').text(initial);
}

function showLogoPreview(dataUrl){
    $('#logo-placeholder').hide();
    $('#logo-preview-img').attr('src', dataUrl).show();
    // Mettre à jour la zone de dépôt
    $('#logo-drop-label').html(
        '<i class="fas fa-check-circle" style="font-size:1.5rem;color:#16a34a;display:block;margin-bottom:6px"></i>'
        +'<span style="font-size:0.85rem;color:#16a34a;font-weight:600">Logo chargé</span><br>'
        +'<span style="font-size:0.75rem;color:#94a3b8">Cliquez pour en changer</span>'
    );
    $('#logo-drop-zone').css({borderColor:'#16a34a',background:'#f0fdf4'});
}

function clearLogoPreview(){
    $('#logo-preview-img').hide().attr('src','');
    $('#logo-placeholder').show();
    $('#logo-drop-label').html(
        '<i class="fas fa-cloud-upload-alt" style="font-size:1.8rem;color:#94a3b8;display:block;margin-bottom:8px"></i>'
        +'<span style="font-size:0.85rem;color:#64748b">Cliquez ou glissez votre logo ici</span><br>'
        +'<span style="font-size:0.75rem;color:#94a3b8">PNG, JPG, SVG, GIF · max 2 Mo</span>'
    );
    $('#logo-drop-zone').css({borderColor:'#cbd5e1',background:'#fafafa'});
}

function handleLogoFile(input){
    var file = input.files && input.files[0];
    if(!file) return;
    if(file.size > 2*1024*1024){ showToast('Fichier trop volumineux (max 2 Mo).','error'); return; }
    var reader = new FileReader();
    reader.onload = function(e){
        var dataUrl = e.target.result;
        showLogoPreview(dataUrl);
        // Stocker temporairement (sera sauvegardé lors du clic Enregistrer)
        $('#logo-file-input').data('pending', dataUrl);
        $('#btn-remove-logo').show();
    };
    reader.readAsDataURL(file);
}

function handleLogoDrop(event){
    event.preventDefault();
    $('#logo-drop-zone').css({borderColor:'#cbd5e1',background:'#fafafa'});
    var file = event.dataTransfer.files && event.dataTransfer.files[0];
    if(!file || !file.type.startsWith('image/')) return;
    if(file.size > 2*1024*1024){ showToast('Fichier trop volumineux (max 2 Mo).','error'); return; }
    var reader = new FileReader();
    reader.onload = function(e){
        var dataUrl = e.target.result;
        showLogoPreview(dataUrl);
        $('#logo-file-input').data('pending', dataUrl);
        $('#btn-remove-logo').show();
    };
    reader.readAsDataURL(file);
}

function applyLogoSettings(){
    var societe = $('#input-societe-nom').val().trim() || 'Kommando';
    // Récupérer le logo en attente OU conserver l'existant
    var pending = $('#logo-file-input').data('pending') || null;
    var dataUrl = pending !== null ? pending : LOGO_DATA_URL;
    saveLogo(dataUrl, societe);
    // Mettre à jour l'aperçu avec les valeurs finales
    previewSociete(societe);
    $('#logo-save-msg').fadeIn(200).delay(3500).fadeOut(400);
    showToast('Paramètres d’impression enregistrés ✔', 'success');
}

function removeLogo(){
    saveLogo('', SOCIETE_NOM);
    clearLogoPreview();
    $('#logo-file-input').val('').data('pending', null);
    $('#btn-remove-logo').hide();
    showToast('Logo supprimé.', 'info');
}


function printHeader(title, subtitle) {
    var logoHtml = LOGO_DATA_URL
        ? '<img src="'+LOGO_DATA_URL+'" style="height:60px;max-width:180px;object-fit:contain;display:block" alt="Logo">'
        : '<div style="width:60px;height:60px;background:#1e40af;border-radius:8px;display:flex;align-items:center;justify-content:center">'
          +'<span style="color:#fff;font-size:1.4rem;font-weight:800">G</span></div>';
    return '<div style="display:flex;align-items:center;gap:18px;padding-bottom:14px;border-bottom:3px solid #1e40af;margin-bottom:18px">'
        + logoHtml
        + '<div style="flex:1">'
        +   '<div style="font-size:1.3rem;font-weight:800;color:#1e293b;line-height:1.2">'+escH(SOCIETE_NOM)+'</div>'
        +   '<div style="font-size:1.05rem;font-weight:700;color:#1e40af;margin-top:4px">'+title+'</div>'
        +   (subtitle ? '<div style="font-size:0.82rem;color:#64748b;margin-top:3px">'+subtitle+'</div>' : '')
        + '</div>'
        + '<div style="text-align:right;font-size:0.78rem;color:#94a3b8;white-space:nowrap">'
        +   'Imprimé le<br><strong>'+new Date().toLocaleDateString('fr-FR')+'</strong>'
        + '</div>'
        + '</div>';
}


// ==================== MENU ADMIN DÉROULANT ====================
var ADMIN_DROPDOWN_PAGES = ['zones','sites_hotels','salles','statuts','fonctions','utilisateurs',
    'societe','famille','sous_famille','categorie','prestation','article',
    'taxe','taxe_nuitee','chambre','droits_acces'];

function toggleAdminMenu(el){
    var $drop=$(el).closest('.nav-dropdown');
    $drop.toggleClass('open');
}

function openAdminDropdownIfNeeded(page){
    if(ADMIN_DROPDOWN_PAGES.indexOf(page) !== -1){
        var $drop=$('.nav-dropdown');
        if(!$drop.hasClass('open')) $drop.addClass('open');
    }
}

// ==================== INIT ====================
$(function(){
    loadDashboard(); showPage('dashboard');
    $(document).on('click','.nav-item[data-page]',function(){$('.nav-item').removeClass('active');$(this).addClass('active');showPage($(this).data('page'));});
    $(document).on('click','.modal-backdrop',function(e){if($(e.target).hasClass('modal-backdrop'))closeModal();});
    $(document).on('keydown',function(e){if(e.key==='Escape')closeModal();});
    $(document).on('input','[name="couleur"]',function(){$('#preview-badge').css('background',$(this).val());});
    $(document).on('input','[name="libelle_statut"]',function(){$('#preview-badge').text($(this).val()||'Aper\u00e7u');});
    $(document).on('change','[name="etat"]',function(){if($(this).closest('#modal-body').length)$('#row-nouvelle-date').toggle($(this).val()==='Reporte');});
    $(document).on('input','.tbl-search',function(){filterTable($(this).data('table'),$(this).val());});
    $(document).on('change','#filtre-hotel-salles',function(){loadTable('salles',{id_hotel:$(this).val()});});
    $(document).on('change','#salle-select',function(){onSalleChange(this);});
    $(document).on('change','#dispo-date',function(){autoFillDateFields(this.value);});
    // Ventes: cascade hotel -> salle
    $(document).on('change','#vente-hotel-filter',function(){var idH=$(this).val();loadVenteSalleSelect(idH,0);checkDispoChambreVente();});
    $(document).on('change','#vente-salle-select',function(){onVenteSalleChange(this);});
});

// ==================== PAGES ====================
const PAGE_INFO={
    dashboard:{title:'Tableau de bord',sub:"Vue d'ensemble"},
    fonctions:{title:'Fonctions',sub:'R\u00e9f\u00e9rentiel des fonctions'},
    utilisateurs:{title:'Utilisateurs',sub:'Gestion des comptes'},
    zones:{title:'Zones',sub:'R\u00e9f\u00e9rentiel zones g\u00e9ographiques'},
    structures:{title:'Structures',sub:'Clients & partenaires'},
    statuts:{title:'Statuts',sub:'Statuts de confirmation'},
    sites_hotels:{title:'Sites H\u00f4tels',sub:'R\u00e9f\u00e9rentiel h\u00f4tels'},
    salles:{title:'Salles',sub:'Salles par h\u00f4tel'},
    disponibilites:{title:'Disponibilit\u00e9 des Salles',sub:'Planning disponibilit\u00e9'},
    hotels_partenaires:{title:'Hôtels Partenaires',sub:'Référentiel des hôtels partenaires'},
    ventes:{title:'Ventes',sub:'Gestion des ventes de salles'},
    rendezvous:{title:'Rendez-Vous',sub:'Mes rendez-vous'},
    visites:{title:'Visites',sub:'Mes visites entreprises'},
    disponibilite_salles:{title:'Disponibilit\u00e9 des Salles',sub:'Planning disponibilit\u00e9 salles'},
    disponibilite_chambre:{title:'Disponibilit\u00e9 des Chambres',sub:'Chambres disponibles par h\u00f4tel'},
    profil:{title:'Mon Profil',sub:'Param\u00e8tres personnels'},
    performances:{title:'Performances',sub:'Classement des agents'},
    proforma:{title:'Proforma',sub:'Documents proforma'},
    societe:{title:'Soci\u00e9t\u00e9',sub:'Informations de la soci\u00e9t\u00e9'},
    famille:{title:'Familles',sub:'R\u00e9f\u00e9rentiel familles'},
    sous_famille:{title:'Sous-Familles',sub:'R\u00e9f\u00e9rentiel sous-familles'},
    taxe:{title:'Taxes',sub:'R\u00e9f\u00e9rentiel taxes'},
    taxe_nuitee:{title:'Taxe de Nuit\u00e9e',sub:'R\u00e9f\u00e9rentiel taxe nuit\u00e9e'},
    categorie:{title:'Cat\u00e9gories',sub:'R\u00e9f\u00e9rentiel cat\u00e9gories'},
    prestation:{title:'Prestations',sub:'R\u00e9f\u00e9rentiel prestations'},
    article:{title:'Articles',sub:'R\u00e9f\u00e9rentiel articles'},
    chambre:{title:'Chambres',sub:'Chambres par h\u00f4tel'},
    droits_acces:{title:"Droits d'acc\u00e8s",sub:'Gestion des droits par r\u00f4le'},
};

function showPage(page){
    $('.page').removeClass('active');$('#page-'+page).addClass('active');
    var info=PAGE_INFO[page]||{title:page,sub:''};
    $('#topbar-title').text(info.title);$('#topbar-sub').text(info.sub);
    // Mettre à jour l'item actif (gère aussi les sous-items dropdown)
    $('.nav-item').removeClass('active');
    $('.nav-item[data-page="'+page+'"]').addClass('active');
    openAdminDropdownIfNeeded(page);
    var loaders={
        dashboard:loadDashboard,
        fonctions:function(){loadTable('fonctions');},
        utilisateurs:function(){initFiltresUtilisateurs();loadUtilisateurs();},
        zones:function(){loadTable('zones');},
        structures:function(){initFiltresStructures();loadStructures();},
        statuts:function(){loadTable('statuts');},
        sites_hotels:function(){loadTable('sites_hotels');},
        salles:function(){loadHotelFilter();loadTable('salles');},
        disponibilite_salles:function(){initFiltresDispo();}, // loadDisponibilites appelé dans le callback de initFiltresDispo
        disponibilite_chambre:function(){initFiltresDispoChambre();loadDispoChambre();},
        rendezvous:function(){initFiltresRdv();},
        visites:function(){initFiltresVisites();},
        hotels_partenaires:function(){initFiltresHp();loadHotelsPartenaires();},
        ventes:function(){initFiltresVentes();loadVentes();},
        profil:function(){loadProfilPage();},
        performances:function(){loadPerformancesPage();},
        societe:function(){loadTable('societe');},
        famille:function(){loadTable('famille');},
        sous_famille:function(){loadTable('sous_famille');},
        taxe:function(){loadTable('taxe');},
        taxe_nuitee:function(){loadTable('taxe_nuitee');},
        categorie:function(){loadTable('categorie');},
        prestation:function(){loadTable('prestation');},
        article:function(){loadTable('article');},
        chambre:function(){loadTable('chambre');},
        droits_acces:function(){loadDroitsAcces('utilisateur');},

    };
    if(loaders[page]) loaders[page]();
}

// ==================== AJAX ====================
function ajaxCall(params,onOk,onFail){
    $.ajax({url:AJAX,type:params.method||'POST',data:params.data||{},
        success:function(res){
            if(res&&res.success){if(onOk)onOk(res);}
            else{showToast((res&&res.message)||'Erreur inconnue','error');if(res&&res.data&&res.data.redirect)window.location=res.data.redirect;if(onFail)onFail(res);}
        },
        error:function(){showToast('Erreur de connexion.','error');}
    });
}

// ==================== DASHBOARD ====================

// ==================== DASHBOARD PERFORMANCES ====================
function getPerfParams(){return {date_debut:$('#filtre-perf-debut').val()||'',date_fin:$('#filtre-perf-fin').val()||''};}
function resetFiltresPerf(){$('#filtre-perf-debut,#filtre-perf-fin').val('');loadPerformances();}
function loadPerformances(){
    var p=getPerfParams();
    var $box=$('#perf-content');
    if(!$box.length) return;
    $box.html('<div style="text-align:center;padding:30px;color:#94a3b8"><i class="fas fa-spinner fa-spin fa-2x"></i></div>');
    $.ajax({url:AJAX,type:'GET',data:{entity:'performances',action:'list',date_debut:p.date_debut,date_fin:p.date_fin},dataType:'json',
        success:function(res){
            if(!res.success){$box.html('<div style="text-align:center;padding:20px;color:#dc2626">'+escH(res.message||'Erreur')+'</div>');return;}
            renderPerformances($box,res.data||[],p);
        },
        error:function(){$box.html('<div style="text-align:center;padding:20px;color:#dc2626">Erreur serveur</div>');}
    });
}
function renderPerformances($box,data,params){
    if(!data.length){$box.html('<div style="text-align:center;padding:30px;color:#94a3b8"><i class="fas fa-trophy fa-2x"></i><br><br>Aucune donn\u00e9e</div>');return;}
    var maxC=Math.max.apply(null,data.map(function(r){return parseInt(r.nb_confirmes)||0;}));
    var maxM=Math.max.apply(null,data.map(function(r){return parseFloat(r.montant_confirme)||0;}));
    var medals=['1\u00b0','2\u00b0','3\u00b0'];
    var rows=data.map(function(r,i){
        var pC=maxC>0?Math.round((parseInt(r.nb_confirmes)||0)/maxC*100):0;
        var pM=maxM>0?Math.round((parseFloat(r.montant_confirme)||0)/maxM*100):0;
        var medal=i<3?'<span style="font-size:1.1rem;font-weight:700">'+medals[i]+'</span>':'<span style="color:#94a3b8;font-weight:700">'+(i+1)+'</span>';
        var bC='<div style="background:#e2e8f0;border-radius:4px;height:6px;margin-top:3px"><div style="background:#1d4ed8;height:6px;border-radius:4px;width:'+pC+'%"></div></div>';
        var bM='<div style="background:#e2e8f0;border-radius:4px;height:6px;margin-top:3px"><div style="background:#16a34a;height:6px;border-radius:4px;width:'+pM+'%"></div></div>';
        return '<tr style="'+(i%2===0?'background:#f8fafc':'')+'">'
            +'<td style="padding:10px;text-align:center">'+medal+'</td>'
            +'<td style="padding:10px"><strong>'+escH(r.agent||r.login_utilisateur||'')+'</strong><br><span style="color:#64748b;font-size:0.76rem">'+escH(r.login_utilisateur||'')+'</span></td>'
            +'<td style="padding:10px;text-align:center;font-weight:600">'+(r.nb_ventes||0)+'</td>'
            +'<td style="padding:10px"><span style="font-weight:700;color:#1d4ed8">'+(r.nb_confirmes||0)+'</span>'+bC+'</td>'
            +'<td style="padding:10px"><span style="font-weight:700;color:#16a34a">'+fmt(r.montant_confirme)+' FCFA</span>'+bM+'</td>'
            +'<td style="padding:10px;text-align:center;color:#d97706;font-weight:600">'+(r.nb_soldees||0)+'</td>'
            +'<td style="padding:10px;text-align:right;color:#475569">'+fmt(r.montant_total)+' FCFA</td>'
            +'</tr>';
    }).join('');
    var th='<tr style="background:#1e40af;color:#fff">'
        +'<th style="padding:8px;text-align:center;width:45px">#</th>'
        +'<th style="padding:8px">Agent</th>'
        +'<th style="padding:8px;text-align:center">Total</th>'
        +'<th style="padding:8px;min-width:150px">Confirm\u00e9es</th>'
        +'<th style="padding:8px;min-width:170px">Mnt Confirm\u00e9</th>'
        +'<th style="padding:8px;text-align:center">Sold\u00e9es</th>'
        +'<th style="padding:8px;text-align:right">Mnt Total</th>'
        +'</tr>';
    var totConf=data.reduce(function(s,r){return s+parseFloat(r.montant_confirme||0);},0);
    var footD='<tr style="background:#1e3a8a;color:#fff;font-weight:700">'
        +'<td colspan="4" style="padding:8px;text-align:right">Total confirmé :</td>'
        +'<td style="padding:8px;font-size:1rem;color:#86efac">'+fmt(totConf)+' FCFA</td>'
        +'<td colspan="2" style="padding:8px"></td>'
        +'</tr>';
    $box.html('<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead>'+th+'</thead><tbody>'+rows+'</tbody><tfoot>'+footD+'</tfoot></table></div>');
}
function printPerformances(){_perfDashExport(getPerfParams(),'print');}
function pdfPerformances(){_perfDashExport(getPerfParams(),'pdf');}
function csvPerformances(){ showToast('Export CSV désactivé.','info'); }
function _perfDashExport(params,mode){
    $.get(AJAX,Object.assign({entity:'performances',action:'list'},params),function(res){
        if(!res.success){showToast(res.message||'Erreur','error');return;}
        var data=res.data||[]; var isPdf=mode==='pdf';
        var medals=['1\u00b0','2\u00b0','3\u00b0'];
        var lignes=data.map(function(r,i){
            return '<tr style="'+(i%2===0?'background:#f8fafc':'')+'">'
                +'<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:700">'+(i<3?medals[i]:i+1)+'</td>'
                +'<td style="padding:8px;border-bottom:1px solid #e2e8f0"><strong>'+(r.agent||r.login_utilisateur||'')+'</strong></td>'
                +'<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center">'+(r.nb_ventes||0)+'</td>'
                +'<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#1d4ed8;font-weight:700">'+(r.nb_confirmes||0)+'</td>'
                +'<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;color:#16a34a;font-weight:700">'+fmt(r.montant_confirme)+' FCFA</td>'
                +'<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#d97706">'+(r.nb_soldees||0)+'</td>'
                +'<td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right">'+fmt(r.montant_total)+' FCFA</td>'
                +'</tr>';
        }).join('')||'<tr><td colspan="7" style="text-align:center;padding:14px;color:#94a3b8">Aucun r\u00e9sultat</td></tr>';
        var deb=params.date_debut,fin=params.date_fin;
        var periode=(deb||fin)?'P\u00e9riode : '+(deb||'...')+' \u2192 '+(fin||'...'):'Toutes p\u00e9riodes';
        var w=window.open('','_blank','width=1050,height=720');
        w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Performances'+(isPdf?' - PDF':'')+'</title>'
            +'<style>body{font-family:Arial,sans-serif;padding:24px;color:#1e293b;font-size:0.87rem}'
            +'table{width:100%;border-collapse:collapse}'
            +(isPdf?'@page{size:A4 landscape;margin:12mm}':'@page{size:A4;margin:12mm}')
            +'@media print{.no-print{display:none}body{padding:10px}}</style></head><body>'
            +printHeader('\uD83C\uDFC6 Performances des Agents', periode)
            +'<div class="no-print" style="margin-bottom:12px">'
            +'<button onclick="window.print()" style="padding:8px 20px;background:'+(isPdf?'#dc2626':'#1d4ed8')+';color:#fff;border:none;border-radius:6px;cursor:pointer">'
            +(isPdf?'\uD83D\uDCC4 Enregistrer en PDF (Imprimer \u2192 PDF)':'\uD83D\uDDA8 Imprimer')+'</button></div>'
            +'<table><thead><tr>'
            +'<th style="padding:8px;background:#1e40af;color:#fff;text-align:center">#</th>'
            +'<th style="padding:8px;background:#1e40af;color:#fff">Agent</th>'
            +'<th style="padding:8px;background:#1e40af;color:#fff;text-align:center">Total</th>'
            +'<th style="padding:8px;background:#1e40af;color:#fff;text-align:center">Confirm\u00e9es</th>'
            +'<th style="padding:8px;background:#1e40af;color:#fff;text-align:right">Mnt Confirm\u00e9</th>'
            +'<th style="padding:8px;background:#1e40af;color:#fff;text-align:center">Sold\u00e9es</th>'
            +'<th style="padding:8px;background:#1e40af;color:#fff;text-align:right">Mnt Total</th>'
            +'</tr></thead><tbody>'+lignes+'</tbody></table></body></html>');
        w.document.close();
    });
}
function _exportPerfCsvDash(data,params){
    if(!data.length){showToast('Aucune donn\u00e9e.','warning');return;}
    var h=['Rang','Agent','Login','Total Ventes','Ventes Confirm\u00e9es','Montant Confirm\u00e9','Ventes Sold\u00e9es','Montant Total'];
    var lines=[h.join(',')];
    data.forEach(function(r,i){
        var c=[i+1,r.agent||r.login_utilisateur||'',r.login_utilisateur||'',r.nb_ventes||0,r.nb_confirmes||0,r.montant_confirme||0,r.nb_soldees||0,r.montant_total||0];
        lines.push(c.map(function(x){return '"'+String(x).replace(/"/g,'""')+'"';}).join(','));
    });
    var blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Performances_'+new Date().toISOString().slice(0,10)+'.csv';a.click();
}
function loadDashboard(){
    $.get(AJAX,{entity:'dashboard_stats',action:'list'},function(res){
        if(!res.success)return;var d=res.data;
        $('#cnt-rdv').text(d.rdv_total);$('#cnt-rdv-mois').text(d.rdv_mois);$('#cnt-visites').text(d.visites_total);
        $('#cnt-hotels').text(d.hotels);$('#cnt-salles').text(d.salles);$('#cnt-users').text(d.utilisateurs);
        $('#cnt-structures').text(d.structures);$('#cnt-ventes').text(d.ventes);
    });
}

// ==================== TABLES ====================
function loadTable(entity,params){
    var $tbody=$('#tbl-'+entity+' tbody');
    $tbody.html('<tr><td colspan="20" style="text-align:center;padding:30px;color:#94a3b8"><i class="fas fa-spinner fa-spin"></i> Chargement...</td></tr>');
    var qParams=Object.assign({entity:entity,action:'list'},params||{});
    $.get(AJAX,qParams,function(res){if(res.success)renderTable(entity,res.data||[]);else showToast(res.message,'error');});
}
function renderTable(entity,data){
    var $tbody=$('#tbl-'+entity+' tbody');$tbody.empty();
    if(!data.length){$tbody.html('<tr><td colspan="20" class="empty-td"><i class="fas fa-database"></i> Aucun enregistrement.</td></tr>');return;}
    data.forEach(function(row,i){$tbody.append(buildRow(entity,row,i+1));});
}
function filterTable(tbl,search){var term=search.toLowerCase();$('#tbl-'+tbl+' tbody tr').each(function(){$(this).toggle(!term||$(this).text().toLowerCase().includes(term));});}
function loadHotelFilter(){
    $.get(AJAX,{entity:'sites_hotels',action:'select'},function(res){
        var $sel=$('#filtre-hotel-salles');$sel.find('option:not(:first)').remove();
        if(res.success)res.data.forEach(function(h){$sel.append('<option value="'+h.id_hotel+'">'+escH(h.nom_hotel)+'</option>');});
    });
}

// ==================== STRUCTURES FILTRES ====================
function initFiltresStructures(){
    $.get(AJAX,{entity:'zones',action:'select'},function(res){
        var $sel=$('#filtre-struct-zone');$sel.find('option:not(:first)').remove();
        if(res.success)res.data.forEach(function(z){$sel.append('<option value="'+z.id_zone+'">'+escH(z.nom_zone)+'</option>');});
    });
}
function loadStructures(){
    var zone=$('#filtre-struct-zone').val()||0;
    var tc=$('#filtre-struct-tc').val()||'';
    loadTable('structures',{id_zone:zone,type_client:tc});
}
function resetFiltresStructures(){$('#filtre-struct-zone').val('');$('#filtre-struct-tc').val('');loadStructures();}

// ==================== DISPONIBILITES FILTRES ====================
function initFiltresDispo(){
    // Charger le select hôtel PUIS charger le tableau (évite la race condition async)
    $.get(AJAX,{entity:'sites_hotels',action:'select'},function(res){
        var $s1=$('#filtre-dispo-hotel');
        $s1.find('option:not(:first)').remove();
        if(res.success) res.data.forEach(function(h){
            $s1.append('<option value="'+h.id_hotel+'">'+escH(h.nom_hotel)+'</option>');
        });
        // Charger les données seulement APRÈS que le select est rempli
        loadDisponibilites();
    });
}
function loadDisponibilites(){
    var params={
        entity:'disponibilite_salles',
        action:'list',
        date_debut:$('#filtre-dispo-debut').val()||'',
        date_fin:$('#filtre-dispo-fin').val()||'',
        id_hotel:parseInt($('#filtre-dispo-hotel').val())||0,
        etat:$('#filtre-dispo-etat').val()||''
    };
    var $tbody=$('#tbl-disponibilite_salles tbody');
    $tbody.html('<tr><td colspan="9" style="text-align:center;padding:30px;color:#94a3b8"><i class="fas fa-spinner fa-spin"></i> Chargement...</td></tr>');
    $.ajax({
        url:AJAX, type:'GET', data:params, dataType:'json',
        success:function(res){
            $tbody.empty();
            if(!res.success){
                showToast(res.message||'Erreur chargement','error');
                $tbody.html('<tr><td colspan="9" class="empty-td"><i class="fas fa-exclamation-triangle"></i> '+escH(res.message||'Erreur')+'</td></tr>');
                return;
            }
            if(!res.data||!res.data.length){
                $tbody.html('<tr><td colspan="9" class="empty-td"><i class="fas fa-database"></i> Aucun enregistrement.</td></tr>');
                return;
            }
            res.data.forEach(function(row,i){$tbody.append(buildRow('disponibilite_salles',row,i+1));});
        },
        error:function(xhr){
            var msg='Erreur serveur';
            try{ var r=JSON.parse(xhr.responseText); msg=r.message||msg; }catch(e){}
            showToast(msg,'error');
            $tbody.html('<tr><td colspan="9" class="empty-td"><i class="fas fa-exclamation-triangle"></i> '+escH(msg)+'</td></tr>');
        }
    });
}
function resetFiltresDispo(){$('#filtre-dispo-debut,#filtre-dispo-fin').val('');$('#filtre-dispo-hotel,#filtre-dispo-etat').val('');loadDisponibilites();}

// ==================== VENTES FILTRES ====================
function initFiltresVentes(){
    $.get(AJAX,{entity:'sites_hotels',action:'select'},function(res){
        var $sh=$('#filtre-vente-hotel');$sh.find('option:not(:first)').remove();
        if(res.success)res.data.forEach(function(h){$sh.append('<option value="'+h.id_hotel+'">'+escH(h.nom_hotel)+'</option>');});
    });
    $.get(AJAX,{entity:'statuts',action:'select'},function(res){
        var $ss=$('#filtre-vente-statut');$ss.find('option:not(:first)').remove();
        if(res.success)res.data.forEach(function(s){
            $ss.append('<option value="'+s.id_statut+'">'+escH(s.libelle_statut)+'</option>');
        });
    });
}
function loadVentes(){
    var $tbody=$('#tbl-ventes tbody');
    $tbody.html('<tr><td colspan="20" style="text-align:center;padding:30px;color:#94a3b8"><i class="fas fa-spinner fa-spin"></i> Chargement...</td></tr>');
    $.ajax({
        url:AJAX, type:'GET', cache:false,
        data:{entity:'ventes',action:'list',
              date_debut:$('#filtre-vente-debut').val()||'',
              date_fin:$('#filtre-vente-fin').val()||'',
              id_hotel:$('#filtre-vente-hotel').val()||0,
              id_statut:$('#filtre-vente-statut').val()||0,
              _t:Date.now()},
        success:function(res){if(res.success){renderTable('ventes',res.data||[]);loadVentesPageCumuls();}else showToast(res.message,'error');},
        error:function(){showToast('Erreur chargement ventes','error');}
    });
}
function resetFiltresVentes(){$('#filtre-vente-debut,#filtre-vente-fin').val('');$('#filtre-vente-hotel,#filtre-vente-statut').val('');loadVentes();}

// ==================== BUILD ROWS ====================
// Modules ouverts à tous pour créer/modifier (pas supprimer)
var OPEN_MODULES=['structures','ventes','rendezvous','visites'];
function actionBtns(entity,id){
    var canDelete=IS_ADMIN||OPEN_MODULES.indexOf(entity)===-1?true:false;
    if(!IS_ADMIN && OPEN_MODULES.indexOf(entity)===-1){
        // lecture seule pour les modules admin
        return '<div class="actions-cell">'
            +'<button class="btn btn-info btn-sm btn-icon" onclick="viewRecord(\''+entity+'\','+id+')" title="Consulter"><i class="fas fa-eye"></i></button>'
            +'</div>';
    }
    return '<div class="actions-cell">'
        +'<button class="btn btn-info btn-sm btn-icon" onclick="viewRecord(\''+entity+'\','+id+')" title="Consulter"><i class="fas fa-eye"></i></button>'
        +'<button class="btn btn-outline btn-sm btn-icon" onclick="editRecord(\''+entity+'\','+id+')" title="Modifier"><i class="fas fa-edit"></i></button>'
        +(IS_ADMIN?'<button class="btn btn-danger btn-sm btn-icon" onclick="confirmDelete(\''+entity+'\','+id+')" title="Supprimer"><i class="fas fa-trash"></i></button>':'')
        +'</div>';
}

function buildRow(entity,r,num){
    if(entity==='fonctions'){
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_fonction)+'</strong></td><td>'+(v(r.descriptif_fonction)||'&mdash;')+'</td><td>'+actionBtns('fonctions',r.id_fonction)+'</td></tr>';
    }
    if(entity==='utilisateurs'){
        var rb=r.role==='superadmin'?'<span class="role-badge role-superadmin"><i class="fas fa-crown"></i> Super Admin</span>':r.role==='administrateur'?'<span class="role-badge role-administrateur"><i class="fas fa-user-shield"></i> Administrateur</span>':r.role==='editeur'?'<span class="role-badge role-editeur"><i class="fas fa-user-edit"></i> Éditeur</span>':'<span class="role-badge role-utilisateur">Utilisateur</span>';
        var ab=r.actif==1?'<span class="actif-badge actif-1">Actif</span>':'<span class="actif-badge actif-0">Inactif</span>';
        var fonctionLabel=v(r.nom_fonction)||v(r.fonction_utilisateur)||'&mdash;';
        return '<tr><td>'+num+'</td><td><strong>'+v(r.login_utilisateur)+'</strong></td><td>'+v(r.nom_utilisateur)+'</td><td>'+v(r.prenoms_utilisateur)+'</td><td>'+(v(r.contacts_utilisateur)||'&mdash;')+'</td><td>'+fonctionLabel+'</td><td>'+rb+'</td><td>'+ab+'</td>'
            +'<td><div class="actions-cell">'
            +'<button class="btn btn-outline btn-sm btn-icon" onclick="editRecord(\'utilisateurs\','+r.id_utilisateur+')"><i class="fas fa-edit"></i></button>'
            +'<button class="btn btn-warning btn-sm btn-icon" onclick="resetPasswordModal('+r.id_utilisateur+',\''+v(r.login_utilisateur)+'\')"><i class="fas fa-key"></i></button>'
            +(r.role!=='superadmin'?'<button class="btn btn-danger btn-sm btn-icon" onclick="confirmDelete(\'utilisateurs\','+r.id_utilisateur+')"><i class="fas fa-trash"></i></button>':'')
            +'</div></td></tr>';
    }
    if(entity==='zones'){
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_zone)+'</strong></td><td>'+(v(r.description_zone)||'&mdash;')+'</td><td>'+actionBtns('zones',r.id_zone)+'</td></tr>';
    }
    if(entity==='structures'){
        return '<tr><td>'+num+'</td>'
            +'<td><strong>'+v(r.raison_sociale)+'</strong></td>'
            +'<td>'+fjBadge(r.forme_juridique)+'</td>'
            +'<td>'+(r.nom_zone?'<span style="background:#ede9fe;color:#7c3aed;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:600">'+v(r.nom_zone)+'</span>':'&mdash;')+'</td>'
            +'<td>'+(v(r.localisation)||'&mdash;')+'</td>'
            +'<td>'+(v(r.telephone_mobile)||v(r.telephone_fixe)||'&mdash;')+'</td>'
            +'<td>'+tcBadge(r.type_client)+'</td>'
            +'<td>'+actionBtns('structures',r.id_structure)+'</td></tr>';
    }
    if(entity==='statuts'){
        return '<tr><td>'+num+'</td><td><span class="status-badge" style="background:'+r.couleur+'">'+v(r.libelle_statut)+'</span></td><td><span class="color-dot" style="background:'+r.couleur+'"></span> <small>'+r.couleur+'</small></td><td>'+actionBtns('statuts',r.id_statut)+'</td></tr>';
    }
    if(entity==='sites_hotels'){
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_hotel)+'</strong></td><td>'+etoiles(r.nombre_etoiles)+' ('+r.nombre_etoiles+')</td><td>'+(r.capacite_chambre||'&mdash;')+' ch.</td><td>'+(v(r.contact1)||'&mdash;')+'</td><td>'+(v(r.contact2)||'&mdash;')+'</td><td>'+actionBtns('sites_hotels',r.id_hotel)+'</td></tr>';
    }
    if(entity==='salles'){
        var hb=r.nom_hotel?'<span style="background:#eff6ff;color:#1d4ed8;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:600">'+v(r.nom_hotel)+'</span>':'&mdash;';
        // Afficher l'état courant calculé côté serveur
        var etat=r.etat_courant||'Libre';
        var etatColors={'Libre':'#16a34a','Reservee':'#dc2626','Fermee pour Travaux':'#d97706','Hors Service':'#6b7280'};
        var etatLabels={'Libre':'Libre','Reservee':'R\u00e9serv\u00e9e','Fermee pour Travaux':'Ferm\u00e9e Travaux','Hors Service':'Hors Service'};
        var eb='<span style="background:'+(etatColors[etat]||'#6b7280')+';color:#fff;padding:2px 10px;border-radius:10px;font-size:0.75rem;font-weight:600">'+(etatLabels[etat]||etat)+'</span>';
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_salle)+'</strong></td><td>'+(r.capacite_salle||'&mdash;')+' pers.</td><td>'+hb+'</td><td>'+eb+'</td><td>'+actionBtns('salles',r.id_salle)+'</td></tr>';
    }
    if(entity==='disponibilite_salles'){
        // Si la salle a un enregistrement de dispo : boutons edit/delete ; sinon : vide
        var actColDS=IS_ADMIN
            ?(r.id_disponibilite
                ?'<td>'+actionBtns('disponibilite_salles',r.id_disponibilite)+'</td>'
                :'<td style="text-align:center"><span style="font-size:0.78rem;color:#94a3b8">— Libre —</span></td>')
            :'';
        var dateInfo = r.date_debut
            ?('<span style="font-size:0.82rem">'+r.date_debut+'</span>')
            :'<span style="color:#94a3b8;font-size:0.8rem">—</span>';
        var dateFinInfo = r.date_fin
            ?('<span style="font-size:0.82rem">'+r.date_fin+'</span>')
            :'<span style="color:#94a3b8;font-size:0.8rem">—</span>';
        return '<tr>'
            +'<td>'+num+'</td>'
            +'<td><strong>'+v(r.nom_salle)+'</strong></td>'
            +'<td>'+(r.capacite_salle||'&mdash;')+' pers.</td>'
            +'<td>'+(v(r.nom_hotel)||'&mdash;')+'</td>'
            +'<td>'+dateInfo+'</td>'
            +'<td>'+dateFinInfo+'</td>'
            +'<td>'+etatBadge(r.etat||'Libre')+'</td>'
            +'<td>'+etatBadge(r.etat_du_jour||'Libre')+'</td>'
            +actColDS
            +'</tr>';
    }
    if(entity==='hotels_partenaires'){
        var etHP=etoiles(r.nombre_etoile);
        return '<tr><td>'+num+'</td>'
            +'<td><strong>'+v(r.nom_hotel_partenaire)+'</strong></td>'
            +'<td>'+etHP+'</td>'
            +'<td>'+(v(r.ville)||'&mdash;')+'</td>'
            +'<td>'+(v(r.quartier)||'&mdash;')+'</td>'
            +'<td>'+(r.nombre_de_chambre||0)+' ch.</td>'
            +'<td>'+(v(r.contact1)||'&mdash;')+'</td>'
            +'<td>'+actionBtns('hotels_partenaires',r.id_hotel_partenaire)+'</td></tr>';
    }
    if(entity==='ventes'){
        var statBadge=r.libelle_statut?'<span class="status-badge" style="background:'+(r.couleur||'#6c757d')+'">'+v(r.libelle_statut)+'</span>':'&mdash;';
        var etatVbadge=r.etat_vente?'<span style="font-size:0.75rem;padding:2px 8px;border-radius:10px;font-weight:600;background:'+(r.etat_vente==='Soldee'?'#f0fdf4;color:#16a34a':r.etat_vente==='Payee en partie'?'#fffbeb;color:#d97706':'#fef2f2;color:#dc2626')+'">'+v(r.etat_vente)+'</span>':'&mdash;';
        var bcIcon=r.bon_commande==='Existant'&&r.fichier_bon_commande?'<a href="pages/ajax.php?entity=ventes&action=download_bc&id='+r.id_vente+'" target="_blank" title="Voir BC" style="color:#2563eb"><i class="fas fa-file-pdf"></i></a>':r.bon_commande==='Existant'?'<span style="color:#d97706"><i class="fas fa-file"></i></span>':'<span style="color:#94a3b8;font-size:0.75rem">Non</span>';
        var relogerBadge=parseInt(r.nb_personnes_reloger||0)>0?'<span style="background:#fef2f2;color:#dc2626;padding:2px 7px;border-radius:10px;font-size:0.75rem;font-weight:700">'+r.nb_personnes_reloger+' \u26a0</span>':'<span style="color:#16a34a">0</span>';
        return '<tr><td>'+num+'</td>'
            +'<td><strong>'+v(r.raison_sociale||'&mdash;')+'</strong></td>'
            +'<td>'+statBadge+'</td>'
            +'<td>'+etatVbadge+'</td>'
            +'<td>'+r.periode_debut+'</td><td>'+r.periode_fin+'</td>'
            +'<td>'+(v(r.nom_hotel)||'&mdash;')+'</td>'
            +'<td><strong>'+v(r.nom_salle)+'</strong></td>'
            +'<td>'+(r.nombre_participants||0)+' pers.</td>'
            +'<td>'+(r.nb_chambres_dispo||0)+'</td>'
            +'<td>'+relogerBadge+'</td>'
            +'<td>'+(v(r.nom_hotel_partenaire)||'&mdash;')+'</td>'
            +'<td>'+bcIcon+'</td>'
            +'<td>'+actionBtns('ventes',r.id_vente)+'</td></tr>';
    }
    if(entity==='disponibilite_chambre'){
        var hb2=r.nom_hotel?'<span style="background:#eff6ff;color:#1d4ed8;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:600">'+v(r.nom_hotel)+'</span>':'&mdash;';
        var actCol=IS_ADMIN?'<td>'+actionBtns('disponibilite_chambre',r.id_dispo_chambre)+'</td>':'';
        var cap=parseInt(r.capacite_chambre||0);
        var occ=parseInt(r.nb_chambres_dispo||0);
        var lib=Math.max(0,cap-occ);
        var pct=cap>0?Math.round(occ/cap*100):0;
        var barColor=pct>=90?'#dc2626':pct>=60?'#d97706':'#16a34a';
        var progressBar='<div style="height:6px;background:#e2e8f0;border-radius:3px;margin-top:4px"><div style="width:'+pct+'%;height:100%;background:'+barColor+';border-radius:3px;transition:width .3s"></div></div>';
        var dispoCell='<div style="display:flex;gap:10px;align-items:center;justify-content:center">'
            +'<span title="Capacit\u00e9 totale" style="font-size:0.78rem;color:#64748b">Cap: <strong>'+cap+'</strong></span>'
            +'<span title="Occup\u00e9es" style="font-size:0.78rem;color:#dc2626">Occ: <strong>'+occ+'</strong></span>'
            +'<span title="Disponibles" style="font-size:0.95rem;font-weight:700;color:#16a34a">Lib: <strong>'+lib+'</strong></span>'
            +'</div>'+progressBar;
        return '<tr><td>'+num+'</td><td>'+(r.date_dispo||'&mdash;')+'</td><td>'+hb2+'</td><td>'+dispoCell+'</td>'+actCol+'</tr>';
    }
    if(entity==='rendezvous'){
        var nvDate=(r.etat==='Reporte'&&r.nouvelle_date_rdv)?'<br><small style="color:#0891b2">\u2192 '+r.nouvelle_date_rdv+'</small>':'';
        return '<tr><td>'+num+'</td><td>'+(r.date_rdv||'&mdash;')+nvDate+'</td><td>'+(r.heure_rdv?r.heure_rdv.substring(0,5):'&mdash;')+'</td><td><strong>'+v(r.nom_entreprise)+'</strong></td><td>'+(v(r.telephone_fixe)||'&mdash;')+'</td><td>'+(v(r.telephone_mobile)||'&mdash;')+'</td><td>'+(v(r.nom_interlocuteur)||'&mdash;')+'</td><td>'+etatBadge(r.etat)+'</td><td style="font-size:0.78rem;color:#64748b">'+v((r.nom_utilisateur||'')+' '+(r.prenoms_utilisateur||''))+'</td><td>'+actionBtns('rendezvous',r.id_rdv)+'</td></tr>';
    }
    if(entity==='visites'){
        var zb=r.nom_zone?'<span style="background:#ede9fe;color:#7c3aed;padding:2px 7px;border-radius:10px;font-size:0.73rem;font-weight:600">'+v(r.nom_zone)+'</span>':'&mdash;';
        var visAct='<div class="actions-cell">'+'<button class="btn btn-info btn-sm btn-icon" onclick="viewVisite('+r.id_visite+')"><i class="fas fa-eye"></i></button>'+'<button class="btn btn-outline btn-sm btn-icon" onclick="editRecord(\'visites\','+r.id_visite+')"><i class="fas fa-edit"></i></button>'+(IS_ADMIN?'<button class="btn btn-danger btn-sm btn-icon" onclick="confirmDelete(\'visites\','+r.id_visite+')"><i class="fas fa-trash"></i></button>':'')+'</div>';
        return '<tr><td>'+num+'</td><td>'+(r.date_visite||'&mdash;')+'</td><td>'+zb+'</td><td><strong>'+v(r.raison_sociale)+'</strong></td><td>'+(v(r.localisation)||'&mdash;')+'</td><td>'+(v(r.nom_interlocuteur)||'&mdash;')+'</td><td>'+tcBadge(r.type_client)+'</td><td style="font-size:0.78rem;color:#64748b">'+v((r.nom_utilisateur||'')+' '+(r.prenoms_utilisateur||''))+'</td><td>'+visAct+'</td></tr>';
    }
    if(entity==='societe'){
        var logoHtml=r.logo_societe?'<img src="'+escH(r.logo_societe)+'" style="height:32px;max-width:80px;object-fit:contain;border-radius:4px">':'<span style="color:#94a3b8;font-size:0.75rem">—</span>';
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_societe)+'</strong></td><td>'+(v(r.type_societe)||'&mdash;')+'</td><td>'+(v(r.localisation_societe)||'&mdash;')+'</td><td>'+(v(r.telephone_fixe)||'&mdash;')+'</td><td>'+(v(r.telephone_mobile)||'&mdash;')+'</td><td>'+(v(r.centre_imposition)||'&mdash;')+'</td><td>'+(v(r.regime_imposition)||'&mdash;')+'</td><td>'+actionBtns('societe',r.id_societe)+'</td></tr>';
    }
    if(entity==='famille'){
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_famille)+'</strong></td><td>'+actionBtns('famille',r.id_famille)+'</td></tr>';
    }
    if(entity==='sous_famille'){
        var famBadge=r.nom_famille?'<span style="background:#ede9fe;color:#7c3aed;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:600">'+v(r.nom_famille)+'</span>':'&mdash;';
        return '<tr><td>'+num+'</td><td>'+famBadge+'</td><td><strong>'+v(r.nom_sous_famille)+'</strong></td><td>'+actionBtns('sous_famille',r.id_sous_famille)+'</td></tr>';
    }
    if(entity==='taxe'){
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_taxe)+'</strong></td><td><span style="background:#ecfdf5;color:#059669;padding:2px 10px;border-radius:10px;font-weight:700">'+parseFloat(r.valeur_taxe||0).toFixed(2)+' %</span></td><td>'+actionBtns('taxe',r.id_taxe)+'</td></tr>';
    }
    if(entity==='taxe_nuitee'){
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_taxe_nuitee)+'</strong></td><td><span style="background:#eff6ff;color:#1d4ed8;padding:2px 10px;border-radius:10px;font-weight:700">'+parseInt(r.valeur_taxe_nuitee||0)+' FCFA</span></td><td>'+actionBtns('taxe_nuitee',r.id_taxe_nuitee)+'</td></tr>';
    }
    if(entity==='categorie'){
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_categorie)+'</strong></td><td>'+actionBtns('categorie',r.id_categorie)+'</td></tr>';
    }
    if(entity==='prestation'){
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_prestation)+'</strong></td><td>'+actionBtns('prestation',r.id_prestation)+'</td></tr>';
    }
    if(entity==='article'){
        var sfBadge=r.nom_sous_famille?'<span style="background:#fef3c7;color:#d97706;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:600">'+v(r.nom_sous_famille)+'</span>':'&mdash;';
        var famLabel=r.nom_famille?'<span style="background:#ede9fe;color:#7c3aed;padding:2px 7px;border-radius:10px;font-size:0.73rem">'+v(r.nom_famille)+'</span>':'&mdash;';
        var prLabel=r.nom_prestation?'<span style="background:#f0fdf4;color:#16a34a;padding:2px 7px;border-radius:10px;font-size:0.73rem">'+v(r.nom_prestation)+'</span>':'&mdash;';
        return '<tr><td>'+num+'</td><td><strong>'+v(r.nom_article)+'</strong></td><td>'+sfBadge+'</td><td>'+famLabel+'</td><td>'+prLabel+'</td><td style="text-align:right;font-weight:600">'+fmt(r.prix_vente_ht)+' FCFA</td><td style="text-align:right;font-weight:600;color:#1d4ed8">'+fmt(r.prix_vente_ttc)+' FCFA</td><td>'+actionBtns('article',r.id_article)+'</td></tr>';
    }
    if(entity==='chambre'){
        var htBadge=r.nom_hotel?'<span style="background:#eff6ff;color:#1d4ed8;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:600">'+v(r.nom_hotel)+'</span>':'&mdash;';
        var catBadge=r.nom_categorie?'<span style="background:#f0fdf4;color:#16a34a;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:600">'+v(r.nom_categorie)+'</span>':'&mdash;';
        return '<tr><td>'+num+'</td><td>'+htBadge+'</td><td>'+catBadge+'</td><td style="text-align:right;font-weight:700;color:#1d4ed8">'+fmt(r.tarif_chambre)+' FCFA</td><td>'+actionBtns('chambre',r.id_chambre)+'</td></tr>';
    }
    return '';
}

// ==================== MODAL ====================
function openModal(title,icon,bodyHtml,size,onSave,saveLabel){
    $('#modal-title').html('<i class="fas '+icon+'"></i> '+title);
    $('#modal-body').html(bodyHtml);
    $('#modal-box').removeClass('modal-lg modal-sm modal-xl').addClass(size||'');
    $('#modal-save').off('click').on('click',onSave).show().html('<i class="fas fa-save"></i> '+(saveLabel||'Enregistrer'));
    $('#modal-backdrop').addClass('show');
    setTimeout(function(){$('#modal-body input:first').focus();},100);
}
function openViewModal(title,icon,html,size){
    $('#modal-title').html('<i class="fas '+icon+'"></i> '+title);
    $('#modal-body').html(html);
    $('#modal-box').removeClass('modal-lg modal-sm modal-xl').addClass(size||'');
    $('#modal-save').hide();$('#modal-backdrop').addClass('show');
}
function closeModal(){$('#modal-backdrop').removeClass('show');}

// ==================== CRUD ====================
var FORM_META={
    fonctions:['Fonction','fa-briefcase','modal-sm'],
    utilisateurs:['Utilisateur','fa-user-plus',''],
    zones:['Zone','fa-map-marked-alt','modal-sm'],
    structures:['\u00c9tablissement / Structure','fa-building','modal-xl'],
    statuts:['Statut','fa-tag','modal-sm'],
    sites_hotels:['Site H\u00f4tel','fa-hotel',''],
    salles:['Salle','fa-door-open',''],
    disponibilite_salles:['Disponibilit\u00e9 Salle','fa-calendar-check','modal-lg'],
    disponibilite_chambre:['Disponibilit\u00e9 Chambre','fa-bed','modal-lg'],
    hotels_partenaires:['H\u00f4tel Partenaire','fa-handshake','modal-lg'],
    ventes:['Vente','fa-euro-sign','modal-xl'],
    rendezvous:['Rendez-Vous','fa-handshake',''],
    visites:['Visite','fa-map-marker-alt','modal-lg'],
    societe:['Soci\u00e9t\u00e9','fa-landmark','modal-xl'],
    famille:['Famille','fa-layer-group','modal-sm'],
    sous_famille:['Sous-Famille','fa-sitemap','modal-sm'],
    taxe:['Taxe','fa-percentage','modal-sm'],
    taxe_nuitee:['Taxe de Nuit\u00e9e','fa-moon','modal-sm'],
    categorie:['Cat\u00e9gorie','fa-list-alt','modal-sm'],
    prestation:['Prestation','fa-concierge-bell','modal-sm'],
    article:['Article','fa-box-open','modal-lg'],
    chambre:['Chambre','fa-bed',''],
};

function openAddForm(entity){
    var meta=FORM_META[entity]||['','fa-edit',''];
    buildFormAndOpen('Nouveau '+meta[0],meta[1],meta[2],entity,{},0);
}
function editRecord(entity,id){
    $.get(AJAX,{entity:entity,action:'get',id:id},function(res){
        if(!res.success||!res.data)return showToast('Introuvable.','error');
        var meta=FORM_META[entity]||['','fa-edit',''];
        buildFormAndOpen('Modifier '+meta[0],meta[1],meta[2],entity,res.data,id);
    });
}
function viewRecord(entity,id){
    $.get(AJAX,{entity:entity,action:'get',id:id},function(res){
        if(!res.success||!res.data)return showToast('Introuvable.','error');
        if(entity==='structures') viewStructure(res.data);
        else if(entity==='ventes') viewVente(res.data);
        else if(entity==='zones') viewZone(res.data);
        else editRecord(entity,id);
    });
}

function buildFormAndOpen(title,ico,sz,entity,data,id){
    var html=buildForm(entity,data);
    $('#modal-title').html('<i class="fas '+ico+'"></i> '+title);
    $('#modal-body').html(html);
    $('#modal-box').removeClass('modal-lg modal-sm modal-xl').addClass(sz||'');
    $('#modal-save').off('click').on('click',function(){saveRecord(entity,id);}).show().html('<i class="fas fa-save"></i> Enregistrer');
    $('#modal-backdrop').addClass('show');
    // Post-inject: charger les selects async
    if(entity==='salles') loadHotelSelect(data.id_hotel);
    if(entity==='disponibilite_salles'){
        loadHotelSelectInto('#dispo-hotel-filter',data.id_hotel);
        // Si modification, pré-afficher la salle déjà choisie et lancer la recherche
        if(data.id_salle&&data.date_debut&&data.date_fin){
            var deb2=data.date_debut.split(' ')[0],fin2=data.date_fin.split(' ')[0];
            setTimeout(function(){
                chercheSallesDisponibles(deb2,fin2,data.id_hotel||0,data.id_disponibilite||0,data.id_salle);
            },300);
        }
        $(document).off('click','#btn-chercher-salles').on('click','#btn-chercher-salles',function(){
            var deb=$('#dispo-debut').val(),fin=$('#dispo-fin').val(),hotel=$('#dispo-hotel-filter').val();
            if(!deb||!fin){showToast('Saisissez une date de d\u00e9but et une date de fin.','error');return;}
            if(deb>fin){showToast('Date d\u00e9but doit \u00eatre ant\u00e9rieure \u00e0 la date fin.','error');return;}
            chercheSallesDisponibles(deb,fin,hotel,data.id_disponibilite||0,null);
        });
    }
    if(entity==='structures') loadZoneSelect(data.id_zone);
    if(entity==='ventes'){
        loadStructureSelect(data.id_structure);
        loadStatutSelect(data.id_statut);
        loadHpSelect(data.id_hotel_partenaire);
        loadVenteHotelSelect(data.id_hotel,data.id_salle);
        if(data.periode_debut){$('#vente-debut').val(data.periode_debut.split(' ')[0]);$('#vente-fin').val(data.periode_fin?data.periode_fin.split(' ')[0]:'');}
        // Bon de commande toggle
        $(document).off('change','#bc-select').on('change','#bc-select',function(){
            $('#bc-file-wrap').toggle($(this).val()==='Existant');
        });
        // Recalcul auto chambres dispo + salles quand hotel ou dates changent
        $(document).off('change.vente','#vente-debut,#vente-fin').on('change.vente','#vente-debut,#vente-fin',function(){
            checkDispoChambreVente();
            // Si un hôtel est déjà sélectionné, recharger les salles avec les nouvelles dates
            var idH=$('#vente-hotel-filter').val();
            if(idH){ loadVenteSalleSelectAvecDispo(parseInt(idH),null); }
        });
        // Changement d'hôtel : vérifier dispo salles pour la période saisie
        $(document).off('change.ventehotel','#vente-hotel-filter').on('change.ventehotel','#vente-hotel-filter',function(){
            checkDispoChambreVente();
            var idH=parseInt($(this).val())||0;
            loadVenteSalleSelectAvecDispo(idH,null);
        });
        // Recalcul relogement quand participants change
        $(document).off('input.vente','[name=nombre_participants]').on('input.vente','[name=nombre_participants]',function(){
            updateRelogement();
        });
        // Si édition : recalcul initial
        if(data.id_vente) setTimeout(checkDispoChambreVente,400);
    }
    if(entity==='disponibilite_chambre'){
        loadHotelSelectInto('#dc-hotel-select',data.id_hotel);
        // Event date : recalc à chaque changement
        $(document).off('change.dc','#dc-date-input').on('change.dc','#dc-date-input',function(){
            recalcDcDispo();
        });
        // Si édition : recalc initial après chargement select
        if(data.id_dispo_chambre){
            setTimeout(function(){
                recalcDcDispo(data.id_dispo_chambre);
            },500);
        } else {
            // Nouvelle entrée : pré-remplir date du jour
            $('#dc-date-input').val(today());
        }
    }
    if(entity==='visites'){
        if(!id) $('#modal-body [name="date_visite"]').val(today());
        loadZoneSelectInto('#visite-zone-select',data.id_zone);
    }
    if(entity==='utilisateurs') loadFonctionSelect(data.id_fonction);
    if(entity==='rendezvous'){if(!id)$('#modal-body [name="date_rdv"]').val(today());$('#row-nouvelle-date').toggle(data.etat==='Reporte');}
    // ── Nouveaux modules ──
    if(entity==='sous_famille'){
        $.get(AJAX,{entity:'famille',action:'select'},function(res){
            var $s=$('#sf-famille-select');$s.find('option:not(:first)').remove();
            if(res.success)res.data.forEach(function(f){$s.append('<option value="'+f.id_famille+'" '+(data.id_famille==f.id_famille?'selected':'')+'>'+escH(f.nom_famille)+'</option>');});
        });
    }
    if(entity==='article'){
        $.get(AJAX,{entity:'sous_famille',action:'select'},function(res){
            var $s=$('#art-sf-select');$s.find('option:not(:first)').remove();
            $s.prepend('<option value="">\u2014 Aucune \u2014</option>');
            if(res.success)res.data.forEach(function(sf){
                var lbl=sf.nom_famille?escH(sf.nom_famille)+' \u203a '+escH(sf.nom_sous_famille):escH(sf.nom_sous_famille);
                $s.append('<option value="'+sf.id_sous_famille+'" '+(data.id_sous_famille==sf.id_sous_famille?'selected':'')+'>'+lbl+'</option>');
            });
        });
        $.get(AJAX,{entity:'prestation',action:'select'},function(res){
            var $s=$('#art-pr-select');$s.find('option:not(:first)').remove();
            if(res.success)res.data.forEach(function(p){$s.append('<option value="'+p.id_prestation+'" '+(data.id_prestation==p.id_prestation?'selected':'')+'>'+escH(p.nom_prestation)+'</option>');});
        });
    }
    if(entity==='chambre'){
        $.get(AJAX,{entity:'sites_hotels',action:'select'},function(res){
            var $s=$('#ch-hotel-select');$s.find('option:not(:first)').remove();
            if(res.success)res.data.forEach(function(h){$s.append('<option value="'+h.id_hotel+'" '+(data.id_hotel==h.id_hotel?'selected':'')+'>'+escH(h.nom_hotel)+'</option>');});
        });
        $.get(AJAX,{entity:'categorie',action:'select'},function(res){
            var $s=$('#ch-cat-select');$s.find('option:not(:first)').remove();
            $s.prepend('<option value="">\u2014 Aucune \u2014</option>');
            if(res.success)res.data.forEach(function(c){$s.append('<option value="'+c.id_categorie+'" '+(data.id_categorie==c.id_categorie?'selected':'')+'>'+escH(c.nom_categorie)+'</option>');});
        });
    }
    setTimeout(function(){$('#modal-body input:first').focus();},150);
}

function saveRecord(entity,id){
    // Ventes avec fichier = FormData pour upload PDF
    if(entity==='ventes'){
        // ── Validation champs obligatoires Point Focal ──
        var pfErrors=[];
        if(!$('#pf-nom').val().trim())      pfErrors.push('Nom du Point Focal');
        if(!$('#pf-prenoms').val().trim())  pfErrors.push('Prénoms du Point Focal');
        if(!$('#pf-fonction').val().trim()) pfErrors.push('Fonction du Point Focal');
        if(!$('#pf-contact1').val().trim()) pfErrors.push('Contact 1 du Point Focal');
        if(!$('#pf-mail').val().trim())     pfErrors.push('Adresse Mail du Point Focal');
        if(pfErrors.length){
            // Mettre en rouge les champs manquants
            ['#pf-nom','#pf-prenoms','#pf-fonction','#pf-contact1','#pf-mail'].forEach(function(sel){
                var $el=$(sel);
                if(!$el.val().trim()) $el.css({border:'1.5px solid #dc2626',background:'#fef2f2'});
                else $el.css({border:'',background:''});
            });
            showToast('⚠️ Champs obligatoires manquants : '+pfErrors.join(', '),'error');
            // Scroller vers Point Focal
            var $sec=$('#pf-nom').closest('.form-group');
            if($sec.length) $sec[0].scrollIntoView({behavior:'smooth',block:'center'});
            return;
        }
        var fd=new FormData();
        fd.append('entity','ventes'); fd.append('action','save'); fd.append('id',id);
        // Champ hôtel (valeur du filtre)
        fd.append('id_hotel',$('#vente-hotel-filter').val()||0);
        $('#modal-body :input[name]').each(function(){
            var n=$(this).attr('name');
            if($(this).is(':file')){
                if(this.files&&this.files[0]) fd.append(n,this.files[0]);
            } else { fd.append(n,$(this).val()); }
        });
        $.ajax({url:AJAX,type:'POST',data:fd,contentType:false,processData:false,
            dataType:'json',
            success:function(res){
                if(!res.success){showToast(res.message||'Erreur serveur','error');return;}
                showToast('Vente enregistrée !','success');closeModal();loadVentes();loadDashboard();
            },
            error:function(xhr){
                // Tenter de parser la réponse PHP pour afficher le vrai message
                var msg='Erreur serveur';
                try{
                    var r=JSON.parse(xhr.responseText);
                    if(r&&r.message) msg=r.message;
                } catch(e){
                    if(xhr.responseText&&xhr.responseText.length<300) msg=xhr.responseText.replace(/<[^>]+>/g,'').trim().slice(0,120);
                }
                showToast('⚠️ '+msg,'error');
            }
        });
        return;
    }
    var data={entity:entity,action:'save',id:id};
    $('#modal-body :input[name]').each(function(){data[$(this).attr('name')]=$(this).val();});
    ajaxCall({data:data},function(){
        showToast('Enregistrement r\u00e9ussi !','success');closeModal();
        if(entity==='structures') loadStructures();
        else if(entity==='ventes') loadVentes();
        else if(entity==='rendezvous') loadRendezVous();
        else if(entity==='visites') loadVisites();
        else if(entity==='disponibilite_salles') loadDisponibilites();
        else if(entity==='disponibilite_chambre') loadDispoChambre();
        else loadTable(entity);
        loadDashboard();
    });
}
function confirmDelete(entity,id){
    if(confirm('Confirmer la suppression ?')){
        ajaxCall({data:{entity:entity,action:'delete',id:id}},function(){
            showToast('Suppression r\u00e9ussie.','success');
            if(entity==='structures') loadStructures();
            else if(entity==='ventes') loadVentes();
            else if(entity==='rendezvous') loadRendezVous();
            else if(entity==='visites') loadVisites();
            else if(entity==='disponibilite_salles') loadDisponibilites();
            else if(entity==='disponibilite_chambre') loadDispoChambre();
            else loadTable(entity);
            loadDashboard();
        });
    }
}

// ==================== FORM HELPERS ====================
function fg(label,input,full){return '<div class="form-group'+(full?' col-full':'')+'">'+(label?'<label>'+label+'</label>':'')+input+'</div>';}
function fi(name,val,placeholder,type){return '<input name="'+name+'" type="'+(type||'text')+'" value="'+v(val)+'" placeholder="'+(placeholder||'')+'">';}
function fn(name,val,placeholder){return '<input name="'+name+'" type="number" min="0" value="'+(parseInt(val)||0)+'" placeholder="'+(placeholder||'')+'">';}
function fsec(icon,label){return '<div class="form-section"><i class="fas '+icon+'"></i> '+label+'</div>';}

// ==================== FORM BUILDERS ====================
function buildForm(entity,d){
    if(entity==='fonctions')    return formFonctions(d);
    if(entity==='utilisateurs') return formUtilisateurs(d);
    if(entity==='zones')        return formZones(d);
    if(entity==='structures')   return formStructures(d);
    if(entity==='statuts')      return formStatuts(d);
    if(entity==='sites_hotels') return formSitesHotels(d);
    if(entity==='salles')       return formSalles(d);
    if(entity==='disponibilite_salles') return formDisponibilites(d);
    if(entity==='disponibilite_chambre') return formDispoChambre(d);
    if(entity==='hotels_partenaires') return formHotelsPartenaires(d);
    if(entity==='ventes'){return formVentes(d);}
    if(entity==='rendezvous')   return formRendezVous(d);
    if(entity==='visites')      return formVisites(d);
    if(entity==='societe')      return formSociete(d);
    if(entity==='famille')      return formFamille(d);
    if(entity==='sous_famille') return formSousFamille(d);
    if(entity==='taxe')         return formTaxe(d);
    if(entity==='taxe_nuitee')  return formTaxeNuitee(d);
    if(entity==='categorie')    return formCategorie(d);
    if(entity==='prestation')   return formPrestation(d);
    if(entity==='article')      return formArticle(d);
    if(entity==='chambre')      return formChambre(d);
    return '<p>Formulaire non trouv\u00e9</p>';
}

function formFonctions(d){
    return '<div class="form-grid">'
        +fg('Nom de la Fonction *',fi('nom_fonction',d.nom_fonction,'Ex: Directeur Commercial'),true)
        +fg('Descriptif','<textarea name="descriptif_fonction" rows="3" placeholder="Description optionnelle...">'+v(d.descriptif_fonction)+'</textarea>',true)
        +'</div>';
}
function formUtilisateurs(d){
    var isNew=!d.id_utilisateur;
    var roleOpts='<option value="utilisateur" '+(d.role==='utilisateur'||!d.role?'selected':'')+'>Utilisateur</option><option value="editeur" '+(d.role==='editeur'?'selected':'')+'>\u00c9diteur</option><option value="administrateur" '+(d.role==='administrateur'?'selected':'')+'>Administrateur</option><option value="superadmin" '+(d.role==='superadmin'?'selected':'')+'>Super Administrateur</option>';
    var actifOpts='<option value="1" '+(d.actif!=0?'selected':'')+'>Actif</option><option value="0" '+(d.actif==0?'selected':'')+'>Inactif</option>';
    return '<div class="form-grid">'+fg('Login *',fi('login_utilisateur',d.login_utilisateur,'Identifiant'))+fg('R\u00f4le','<select name="role">'+roleOpts+'</select>')+fg('Nom *',fi('nom_utilisateur',d.nom_utilisateur))+fg('Pr\u00e9noms *',fi('prenoms_utilisateur',d.prenoms_utilisateur))+fg('Contact',fi('contacts_utilisateur',d.contacts_utilisateur))+fg('Fonction','<select name="id_fonction" id="user-fonction-select"><option value="">\u2014 S\u00e9lectionner \u2014</option></select>')+fg('Statut','<select name="actif">'+actifOpts+'</select>')+(isNew?fg('Mot de passe * (min.6)',fi('mot_de_passe','','','password')):'<div></div>')+'</div>';
}

function formZones(d){
    return '<div class="form-grid">'+fg('Nom de la Zone *',fi('nom_zone',d.nom_zone,'Ex: Zone Nord, Abidjan...'),true)+fg('Description','<textarea name="description_zone" rows="3" placeholder="Description optionnelle...">'+v(d.description_zone)+'</textarea>',true)+'</div>';
}

function formStatuts(d){
    return '<div class="form-grid">'+fg('Libell\u00e9 *',fi('libelle_statut',d.libelle_statut),true)+fg('Couleur','<input type="color" name="couleur" value="'+(d.couleur||'#2563eb')+'" style="height:40px;padding:2px;cursor:pointer;">',true)+fg('Aper\u00e7u','<span class="status-badge" id="preview-badge" style="background:'+(d.couleur||'#2563eb')+'">'+v(d.libelle_statut||'Aper\u00e7u')+'</span>',true)+'</div>';
}

function formSitesHotels(d){
    var nb=parseInt(d.nombre_etoiles)||1; var opts='';
    for(var i=1;i<=5;i++) opts+='<option value="'+i+'" '+(nb===i?'selected':'')+'>'+'⭐'.repeat(i)+' ('+i+')</option>';
    return '<div class="form-grid">'+fg('Nom H\u00f4tel *',fi('nom_hotel',d.nom_hotel),true)+fg('\u00c9toiles','<select name="nombre_etoiles">'+opts+'</select>')+fg('Capacit\u00e9 Chambres',fn('capacite_chambre',d.capacite_chambre))+fg('Contact 1',fi('contact1',d.contact1))+fg('Contact 2',fi('contact2',d.contact2))+'</div>';
}

function formSalles(d){
    return '<div class="form-grid">'+fg('Nom Salle *',fi('nom_salle',d.nom_salle),true)+fg('Capacit\u00e9 (pers.)',fn('capacite_salle',d.capacite_salle))+fg('Site H\u00f4tel','<select name="id_hotel" id="hotel-select"><option value="">Chargement...</option></select>')+'</div>';
}

function formStructures(d){
    var fjOpts=['SA','SARL','SAS','Public','ONG','Autre'].map(function(x){return '<option value="'+x+'" '+(d.forme_juridique===x?'selected':'')+'>'+x+'</option>';}).join('');
    var tcOpts=['Prospect','Client','Partenaire'].map(function(x){return '<option value="'+x+'" '+(d.type_client===x?'selected':'')+'>'+x+'</option>';}).join('');
    return '<div class="form-grid">'
        +fsec('fa-building','Identification')
        +fg('Raison Sociale *',fi('raison_sociale',d.raison_sociale,'Nom de l\'entreprise'),true)
        +fg('Forme Juridique','<select name="forme_juridique">'+fjOpts+'</select>')
        +fg('N\u00b0 Registre de Commerce',fi('registre_commerce',d.registre_commerce))
        +fg('N\u00b0 Compte Contribuable',fi('num_compte_contribuable',d.num_compte_contribuable))
        +fg('Type Client','<select name="type_client">'+tcOpts+'</select>')
        +fsec('fa-map-marker-alt','Localisation')
        +fg('Zone G\u00e9ographique','<select name="id_zone" id="zone-select"><option value="">Chargement...</option></select>')
        +fg('Localisation / Ville',fi('localisation',d.localisation,'Ville, quartier...'))
        +fg('Adresse Postale',fi('adresse_postale',d.adresse_postale),true)
        +fsec('fa-phone','Contacts')
        +fg('T\u00e9l\u00e9phone Fixe',fi('telephone_fixe',d.telephone_fixe))
        +fg('T\u00e9l\u00e9phone Mobile',fi('telephone_mobile',d.telephone_mobile))
        +fg('Adresse Mail',fi('adresse_mail',d.adresse_mail,'','email'),true)
        +fsec('fa-user-tie','Interlocuteur')
        +fg('Nom & Pr\u00e9noms',fi('nom_interlocuteur',d.nom_interlocuteur),true)
        +fg('Contact Perso',fi('contact_interlocuteur',d.contact_interlocuteur))
        +fg('Fonction',fi('fonction_interlocuteur',d.fonction_interlocuteur))
        +fsec('fa-briefcase','Informations Commerciales')
        +fg('Produits & Services','<textarea name="produits_services" rows="3">'+v(d.produits_services)+'</textarea>',true)
        +fg('Mode de Paiement',fi('mode_paiement',d.mode_paiement))
        +fg('D\u00e9lai de Paiement',fi('delai_paiement',d.delai_paiement))
        +fg('Conditions Particuli\u00e8res','<textarea name="conditions_particulieres" rows="2">'+v(d.conditions_particulieres)+'</textarea>',true)
        +fg('Observations','<textarea name="observations" rows="3">'+v(d.observations)+'</textarea>',true)
        +'</div>';
}

function formDisponibilites(d){
    var etatOpts=['Libre','Reservee','Fermee pour Travaux','Hors Service'].map(function(e){return '<option value="'+e+'" '+(d.etat===e?'selected':'')+'>'+(ETAT_LABELS[e]||e)+'</option>';}).join('');
    var deb=d.date_debut?d.date_debut.split(' ')[0]:'';var fin=d.date_fin?d.date_fin.split(' ')[0]:'';
    var salleActuelle=d.id_salle
        ?'<div id="salle-choisie-info" style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:10px;font-size:0.85rem"><i class="fas fa-check-circle" style="color:#16a34a"></i> <strong>'+v(d.nom_salle||'')+'</strong>'+(d.capacite_salle?' &mdash; '+d.capacite_salle+' pers.':'')+' &mdash; '+v(d.nom_hotel||'')+'</div><input type="hidden" name="id_salle" id="dispo-id-salle" value="'+d.id_salle+'">'
        :'<div style="color:#94a3b8;font-style:italic;font-size:0.84rem;padding:6px 0"><i class="fas fa-info-circle"></i> Choisissez une p\u00e9riode puis cliquez Rechercher</div><input type="hidden" name="id_salle" id="dispo-id-salle" value="">';
    return '<div class="form-grid">'
        +'<div style="grid-column:1/-1;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px">'
        +'<div style="font-weight:700;color:#1e40af;font-size:0.8rem;text-transform:uppercase;letter-spacing:.06em;margin-bottom:12px"><i class="fas fa-calendar-alt"></i> \u00c9tape 1 \u2014 P\u00e9riode &amp; H\u00f4tel</div>'
        +'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px">'
        +'<div><div style="font-size:0.78rem;font-weight:600;color:#64748b;margin-bottom:4px">Date D\u00e9but *</div><input type="date" name="date_debut" id="dispo-debut" value="'+deb+'" style="width:100%;box-sizing:border-box;padding:8px;border:1.5px solid #e2e8f0;border-radius:6px"></div>'
        +'<div><div style="font-size:0.78rem;font-weight:600;color:#64748b;margin-bottom:4px">Date Fin *</div><input type="date" name="date_fin" id="dispo-fin" value="'+fin+'" style="width:100%;box-sizing:border-box;padding:8px;border:1.5px solid #e2e8f0;border-radius:6px"></div>'
        +'<div><div style="font-size:0.78rem;font-weight:600;color:#64748b;margin-bottom:4px">Site H\u00f4tel (filtre)</div><select id="dispo-hotel-filter" style="width:100%;box-sizing:border-box;padding:8px;border:1.5px solid #e2e8f0;border-radius:6px"><option value="">Tous les h\u00f4tels</option></select></div>'
        +'</div><button type="button" id="btn-chercher-salles" class="btn btn-primary" style="width:100%"><i class="fas fa-search"></i> Voir les salles disponibles</button></div>'
        +'<div style="grid-column:1/-1;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px">'
        +'<div style="font-weight:700;color:#1e40af;font-size:0.8rem;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px"><i class="fas fa-door-open"></i> \u00c9tape 2 \u2014 S\u00e9lectionner une salle</div>'
        +'<div id="dispo-salles-box">'+salleActuelle+'</div></div>'
        +fg('\u00c9tape 3 \u2014 \u00c9tat *','<select name="etat" style="font-weight:600">'+etatOpts+'</select>',true)
        +'</div>';
}

function formHotelsPartenaires(d){
    var et=parseInt(d.nombre_etoile)||1; var etOpts='';
    for(var i=1;i<=5;i++) etOpts+='<option value="'+i+'" '+(i===et?'selected':'')+'>'+('\u2605').repeat(i)+'</option>';
    return '<div class="form-grid">'
        +fg('Nom H\u00f4tel Partenaire *',fi('nom_hotel_partenaire',d.nom_hotel_partenaire,'Nom de l\'h\u00f4tel'),true)
        +fg('\u00c9toiles','<select name="nombre_etoile">'+etOpts+'</select>')
        +fg('Ville',fi('ville',d.ville))
        +fg('Quartier',fi('quartier',d.quartier))
        +fg('Nombre de Chambres',fn('nombre_de_chambre',d.nombre_de_chambre))
        +fg('T\u00e9l. Fixe',fi('telephone_fixe',d.telephone_fixe))
        +fg('Contact 1',fi('contact1',d.contact1))
        +fg('Contact 2',fi('contact2',d.contact2))
        +fg('Adresse Mail',fi('adresse_mail',d.adresse_mail,'','email'),true)
        +'</div>';
}
function formVentes(d){
    var deb=d.periode_debut?d.periode_debut.split(' ')[0]:'';
    var fin=d.periode_fin?d.periode_fin.split(' ')[0]:'';
    var etatOpts=['A credit','Payee en partie','Soldee'].map(function(e){
        var labels={'A credit':'\u00c0 cr\u00e9dit','Payee en partie':'Pay\u00e9e en partie','Soldee':'Sold\u00e9e'};
        return '<option value="'+e+'" '+(d.etat_vente===e?'selected':'')+'>'+labels[e]+'</option>';
    }).join('');
    var bcOpts=['Non existant','Existant'].map(function(e){return '<option value="'+e+'" '+(d.bon_commande===e?'selected':'')+'>'+e+'</option>';}).join('');
    var bcFile=d.bon_commande==='Existant'&&d.fichier_bon_commande
        ?'<a href="pages/ajax.php?entity=ventes&action=download_bc&id='+(d.id_vente||'')+'" target="_blank" class="btn btn-outline btn-sm" style="margin-top:6px"><i class="fas fa-file-pdf" style="color:#dc2626"></i> Voir le BC actuel</a>':'';
    return '<div class="form-grid">'
        +fsec('fa-calendar-alt','P\u00e9riode')
        +fg('Date D\u00e9but *','<input type="date" name="periode_debut" id="vente-debut" value="'+deb+'">')
        +fg('Date Fin *','<input type="date" name="periode_fin" id="vente-fin" value="'+fin+'">')
        +fsec('fa-building','Structure cliente')
        +fg('Raison Sociale *','<select name="id_structure" id="struct-select"><option value="">Chargement...</option></select>',true)
        +fg('Statut de la vente *','<select name="id_statut" id="statut-select"><option value="">Chargement...</option></select>')
        +fsec('fa-hotel','H\u00f4tel &amp; Salle')
        +fg('Site H\u00f4tel','<select id="vente-hotel-filter"><option value="">Tous les h\u00f4tels</option></select>')
        +fg('Chambres disponibles (auto)','<input type="number" name="nb_chambres_dispo" id="vente-nb-chambres" value="'+(d.nb_chambres_dispo||0)+'" readonly style="background:#f1f5f9;cursor:not-allowed">')
        +'<div id="vente-salle-dispo-banner" style="display:none;grid-column:1/-1;border-radius:8px;padding:10px 14px;font-size:0.85rem;margin-top:2px"></div>'
        +fg('Salle *','<select name="id_salle" id="vente-salle-select" onchange="onVenteSalleChange(this)"><option value="">S\u00e9lectionner une salle...</option></select>')
        +'<div id="vente-salle-info" style="display:none;grid-column:1/-1;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 14px;font-size:0.85rem"></div>'
        +'<div id="vente-dispo-info" style="display:none;grid-column:1/-1;border-radius:8px;padding:10px 14px;font-size:0.85rem"></div>'
        +fsec('fa-users','Participants &amp; Relogement')
        +fg('Nombre de participants',fn('nombre_participants',d.nombre_participants))
        +fg('Personnes \u00e0 reloger (auto)','<input type="number" name="nb_personnes_reloger" id="vente-nb-reloger" value="'+(d.nb_personnes_reloger||0)+'" readonly style="background:#f1f5f9;cursor:not-allowed">')
        +fg('H\u00f4tel Partenaire','<select name="id_hotel_partenaire" id="hp-select" disabled style="opacity:0.45;cursor:not-allowed;background:#f1f5f9"><option value="">\u2014 Aucun (relogement requis) \u2014</option></select>')
        +fsec('fa-euro-sign','Finances')
        +fg('Montant de la vente (FCFA)','<input type="number" name="montant_vente" value="'+(d.montant_vente||0)+'" min="0" step="1000">')
        +fg('\u00c9tat de la vente *','<select name="etat_vente">'+etatOpts+'</select>')
        +fg('Bon de commande','<select name="bon_commande" id="bc-select">'+bcOpts+'</select>')
        +'<div id="bc-file-wrap" style="'+(d.bon_commande==='Existant'?'':'display:none')+';grid-column:1/-1">'
        +fg('Fichier PDF (bon de commande)','<input type="file" name="fichier_bon_commande" accept=".pdf">'+bcFile,true)
        +'</div>'
        +fsec('fa-user','Point Focal')
        +fg('Nom *','<input name="nom_point_focal" type="text" id="pf-nom" value="'+v(d.nom_point_focal)+'" required>')
        +fg('Pr\u00e9noms *','<input name="prenom_point_focal" type="text" id="pf-prenoms" value="'+v(d.prenom_point_focal)+'" required>')
        +fg('Fonction *','<input name="fonction_point_focal" type="text" id="pf-fonction" value="'+v(d.fonction_point_focal)+'" placeholder="Ex: DG, Directeur commercial..." required>')
        +fg('Contact 1 *','<input name="contact1" type="text" id="pf-contact1" value="'+v(d.contact1)+'" required>')
        +fg('Contact 2',fi('contact2',d.contact2))
        +fg('Adresse Mail *','<input name="adresse_mail_pf" type="email" id="pf-mail" value="'+v(d.adresse_mail_pf)+'" required>',true)
        +'</div>';
}


// ==================== CUMULS VENTES PAGE ====================
function loadVentesPageCumuls(){
    $.get(AJAX,{entity:'ventes',action:'cumuls_bc'},function(res){
        if(!res.success) return;
        var c=res.data;
        var f=function(v){return parseFloat(v||0).toLocaleString('fr-FR',{minimumFractionDigits:0})+' FCFA';};
        $('#page-cum-solde').text(f(c.solde));
        $('#page-cum-partiel').text(f(c.partiel));
        $('#page-cum-credit').text(f(c.credit));
        // Calculer le total général
        var total=parseFloat(c.solde||0)+parseFloat(c.partiel||0)+parseFloat(c.credit||0);
        $('#page-cum-total').text(f(total));
    });
}

function loadVentesCumuls(){
    $.get(AJAX,{entity:'ventes',action:'cumuls_bc'},function(res){
        if(!res.success) return;
        var c=res.data;
        var f=function(v){return parseFloat(v||0).toLocaleString('fr-FR',{minimumFractionDigits:0})+ ' FCFA';};
        $('#cum-solde').text(f(c.solde));
        $('#cum-partiel').text(f(c.partiel));
        $('#cum-credit').text(f(c.credit));
    });
}
function formDispoChambre(d){
    var dat=d.date_dispo?d.date_dispo.split(' ')[0]:'';
    return '<div class="form-grid">'
        +fg('Date *','<input type="date" name="date_dispo" id="dc-date-input" value="'+v(dat)+'">')
        +fg('Site H\u00f4tel *','<select name="id_hotel" id="dc-hotel-select" onchange="onDcHotelChange(this)"><option value="">Chargement...</option></select>')
        // Ligne récap capacité (lecture seule)
        +'<div style="grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">'
        +'<div>'+fg('Capacit\u00e9 totale (auto)','<input type="number" id="dc-capacite" value="'+(d.capacite_chambre||0)+'" readonly style="background:#f1f5f9;cursor:not-allowed;font-weight:700;color:#1e40af">')+'</div>'
        +'<div>'+fg('D\u00e9j\u00e0 enregistr\u00e9 (auto)','<input type="number" id="dc-occupees" value="0" readonly style="background:#f1f5f9;cursor:not-allowed;font-weight:700;color:#dc2626">')+'</div>'
        +'<div>'+fg('Chambres disponibles *','<input type="number" name="nb_chambres_dispo" id="dc-nb-dispo" value="'+(d.nb_chambres_dispo||0)+'" min="0" placeholder="Auto-calcul\u00e9">')+'</div>'
        +'</div>'
        +'<div id="dc-calcul-info" style="display:none;grid-column:1/-1;border-radius:8px;padding:10px 14px;font-size:0.85rem"></div>'
        +'</div>';
}
function formRendezVous(d){
    var etatOpts=['Confirme','Non Confirme','Annule','Reporte'].map(function(e){return '<option value="'+e+'" '+(d.etat===e?'selected':'')+'>'+(ETAT_LABELS[e]||e)+'</option>';}).join('');
    var nvD=d.etat==='Reporte'?'flex':'none'; var nvV=d.nouvelle_date_rdv?d.nouvelle_date_rdv.split(' ')[0]:'';
    return '<div class="form-grid">'+fg('Date *','<input type="date" name="date_rdv" value="'+v(d.date_rdv?d.date_rdv.split(' ')[0]:'')+'">')+fg('Heure','<input type="time" name="heure_rdv" value="'+v(d.heure_rdv?d.heure_rdv.substring(0,5):'')+'">')+fg('Entreprise *',fi('nom_entreprise',d.nom_entreprise),true)+fg('T\u00e9l. Fixe',fi('telephone_fixe',d.telephone_fixe))+fg('T\u00e9l. Mobile',fi('telephone_mobile',d.telephone_mobile))+fg('Interlocuteur',fi('nom_interlocuteur',d.nom_interlocuteur),true)+fg('Contact Interlo.',fi('contact_interlocuteur',d.contact_interlocuteur),true)+fg('\u00c9tat','<select name="etat">'+etatOpts+'</select>')+'<div class="form-group" id="row-nouvelle-date" style="display:'+nvD+';flex-direction:column;gap:5px"><label>Nouvelle Date (Report\u00e9)</label><input type="date" name="nouvelle_date_rdv" value="'+v(nvV)+'"></div></div>';
}

function formVisites(d){
    var tc=d.type_client||'Prospect';
    var tcOpts=['Prospect','Client','Partenaire'].map(function(x){return '<option value="'+x+'" '+(tc===x?'selected':'')+'>'+x+'</option>';}).join('');
    return '<div class="form-grid">'+fsec('fa-calendar-day','Visite')+fg('Date *','<input type="date" name="date_visite" value="'+v(d.date_visite?d.date_visite.split(' ')[0]:'')+'">')+fg('Heure','<input type="time" name="heure_visite" value="'+v(d.heure_visite?d.heure_visite.substring(0,5):'')+'">'+fsec('fa-building','Entreprise')+fg('Zone G\u00e9ographique','<select name="id_zone" id="visite-zone-select"><option value="">S\u00e9lectionner...</option></select>')+fg('Raison Sociale *',fi('raison_sociale',d.raison_sociale),true)+fg('Forme Juridique',fi('forme_juridique',d.forme_juridique,'SARL, SA...'))+fg('N\u00b0 RC',fi('registre_commerce',d.registre_commerce))+fg('N\u00b0 CC',fi('num_compte_contribuable',d.num_compte_contribuable))+fg('Adresse Postale',fi('adresse_postale',d.adresse_postale))+fg('Localisation',fi('localisation',d.localisation))+fg('Contact Ent.',fi('contact_entreprise',d.contact_entreprise))+fg('T\u00e9l. Fixe',fi('telephone_fixe',d.telephone_fixe))+fg('T\u00e9l. Mobile',fi('telephone_mobile',d.telephone_mobile))+fg('Email',fi('adresse_mail',d.adresse_mail,'','email'))+fsec('fa-user-tie','Interlocuteur')+fg('Nom & Pr\u00e9noms',fi('nom_interlocuteur',d.nom_interlocuteur),true)+fg('Contact',fi('contact_interlocuteur',d.contact_interlocuteur))+fg('Fonction',fi('fonction_interlocuteur',d.fonction_interlocuteur))+fsec('fa-briefcase','Commercial')+fg('Type Client','<select name="type_client">'+tcOpts+'</select>')+fg('Produits & Services','<textarea name="produits_services" rows="3">'+v(d.produits_services)+'</textarea>',true)+fg('Mode Paiement',fi('mode_paiement',d.mode_paiement))+fg('D\u00e9lai Paiement',fi('delai_paiement',d.delai_paiement))+fg('Conditions',v(d.conditions_particulieres)&&'<textarea name="conditions_particulieres" rows="2">'+v(d.conditions_particulieres)+'</textarea>'||'<textarea name="conditions_particulieres" rows="2"></textarea>',true)+fg('Observations','<textarea name="observations" rows="3">'+v(d.observations)+'</textarea>',true))+'</div>';
}



// ==================== NOUVELLES ENTITÉS FORMULAIRES ====================
function formSociete(d){
    var pendingLogo='', pendingSig='';
    return '<div class="form-grid">'
        +fsec('fa-landmark','Identification')
        +fg('Nom soci\u00e9t\u00e9 *',fi('nom_societe',d.nom_societe,'Ex: SARL Excellence'),true)
        +fg('Type soci\u00e9t\u00e9',fi('type_societe',d.type_societe,'SARL, SA, Public...'))
        +fsec('fa-map-marker-alt','Coordonn\u00e9es')
        +fg('Adresse','<textarea name="adresse_societe" rows="2" placeholder="Adresse postale complète">'+v(d.adresse_societe)+'</textarea>',true)
        +fg('Localisation',fi('localisation_societe',d.localisation_societe,'Ville, quartier...'))
        +fg('T\u00e9l\u00e9phone Fixe',fi('telephone_fixe',d.telephone_fixe))
        +fg('T\u00e9l\u00e9phone Mobile',fi('telephone_mobile',d.telephone_mobile))
        +fsec('fa-file-invoice','Informations Fiscales')
        +fg('Centre d\u2019imposition',fi('centre_imposition',d.centre_imposition))
        +fg('R\u00e9gime d\u2019imposition',fi('regime_imposition',d.regime_imposition))
        +fg('Compte contribuable',fi('compte_contribuable',d.compte_contribuable))
        +fg('N\u00b0 Registre de Commerce',fi('numero_registre_commerce',d.numero_registre_commerce))
        +fsec('fa-image','Visuels')
        +fg('Logo',
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'
            +'<input type="file" id="soc-logo-file" accept="image/*" style="font-size:0.82rem" onchange="previewSocImg(this,\'soc-logo-preview\',\'logo_societe\')">'
            +'<img id="soc-logo-preview" src="'+(d.logo_societe||'')+'" style="height:48px;max-width:140px;object-fit:contain;border-radius:6px;border:1px solid #e2e8f0;'+(d.logo_societe?'':'display:none')+'">'
            +'<input type="hidden" name="logo_societe" id="logo_societe_val" value="">'
            +'</div>',true)
        +fg('Signature & Cachet',
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'
            +'<input type="file" id="soc-sig-file" accept="image/*" style="font-size:0.82rem" onchange="previewSocImg(this,\'soc-sig-preview\',\'signature_cachet\')">'
            +'<img id="soc-sig-preview" src="'+(d.signature_cachet||'')+'" style="height:48px;max-width:140px;object-fit:contain;border-radius:6px;border:1px solid #e2e8f0;'+(d.signature_cachet?'':'display:none')+'">'
            +'<input type="hidden" name="signature_cachet" id="signature_cachet_val" value="">'
            +'</div>',true)
        +'</div>';
}
function previewSocImg(input, previewId, hiddenName){
    var file=input.files&&input.files[0]; if(!file) return;
    var reader=new FileReader();
    reader.onload=function(e){
        var dUrl=e.target.result;
        $('#'+previewId).attr('src',dUrl).show();
        $('[name="'+hiddenName+'"]').val(dUrl);
    };
    reader.readAsDataURL(file);
}
function formFamille(d){
    return '<div class="form-grid">'+fg('Nom famille *',fi('nom_famille',d.nom_famille,'Ex: Hébergement'),true)+'</div>';
}
function formSousFamille(d){
    return '<div class="form-grid">'
        +fg('Famille *','<select name="id_famille" id="sf-famille-select"><option value="">Chargement...</option></select>',true)
        +fg('Nom sous-famille *',fi('nom_sous_famille',d.nom_sous_famille,'Ex: Chambre Standard'),true)
        +'</div>';
}
function formTaxe(d){
    return '<div class="form-grid">'
        +fg('Nom taxe *',fi('nom_taxe',d.nom_taxe,'Ex: TVA'),true)
        +fg('Valeur (%)',
            '<div style="position:relative"><input type="number" name="valeur_taxe" min="0" max="100" step="0.01" value="'+(parseFloat(d.valeur_taxe||0).toFixed(2))+'" placeholder="Ex: 18.00" style="padding-right:36px"><span style="position:absolute;right:10px;top:50%;transform:translateY(-50%);color:#64748b;font-weight:600">%</span></div>',
            true)
        +'</div>';
}
function formTaxeNuitee(d){
    return '<div class="form-grid">'
        +fg('Nom taxe nuit\u00e9e *',fi('nom_taxe_nuitee',d.nom_taxe_nuitee,'Ex: Taxe de séjour'),true)
        +fg('Valeur',
            '<div style="position:relative"><input type="number" name="valeur_taxe_nuitee" min="0" step="1" value="'+(parseInt(d.valeur_taxe_nuitee||0))+'" placeholder="Ex: 2000"><span style="position:absolute;right:10px;top:50%;transform:translateY(-50%);color:#64748b;font-weight:600">FCFA</span></div>',
            true)
        +'</div>';
}
function formCategorie(d){
    return '<div class="form-grid">'+fg('Nom cat\u00e9gorie *',fi('nom_categorie',d.nom_categorie,'Ex: Suite Deluxe'),true)+'</div>';
}
function formPrestation(d){
    return '<div class="form-grid">'+fg('Nom prestation *',fi('nom_prestation',d.nom_prestation,'Ex: Petit-déjeuner inclus'),true)+'</div>';
}
function formArticle(d){
    return '<div class="form-grid">'
        +fsec('fa-box-open','Identification')
        +fg('Nom article *',fi('nom_article',d.nom_article,'Nom de l\'article'),true)
        +fg('Sous-Famille','<select name="id_sous_famille" id="art-sf-select"><option value="">Chargement...</option></select>')
        +fg('Prestation','<select name="id_prestation" id="art-pr-select"><option value="">\u2014 Aucune \u2014</option></select>')
        +fsec('fa-euro-sign','Tarification')
        +fg('Prix de vente HT (FCFA)',
            '<input type="number" name="prix_vente_ht" min="0" step="0.01" value="'+(parseFloat(d.prix_vente_ht||0).toFixed(2))+'">')
        +fg('Prix de vente TTC (FCFA)',
            '<input type="number" name="prix_vente_ttc" min="0" step="0.01" value="'+(parseFloat(d.prix_vente_ttc||0).toFixed(2))+'">')
        +'</div>';
}
function formChambre(d){
    return '<div class="form-grid">'
        +fg('Site H\u00f4tel *','<select name="id_hotel" id="ch-hotel-select"><option value="">Chargement...</option></select>',true)
        +fg('Cat\u00e9gorie *','<select name="id_categorie" id="ch-cat-select"><option value="">Chargement...</option></select>')
        +fg('Tarif chambre (FCFA)',
            '<input type="number" name="tarif_chambre" min="0" step="100" value="'+(parseFloat(d.tarif_chambre||0))+'">')
        +'</div>';
}


// ==================== UTILISATEURS ====================
function initFiltresUtilisateurs(){
    // Charger la liste des fonctions dans le filtre
    var $sel=$('#filtre-util-fonction');
    if(!$sel.length) return;
    $sel.find('option:not(:first)').remove();
    $.get(AJAX,{entity:'fonctions',action:'select'},function(res){
        if(res.success) res.data.forEach(function(f){
            $sel.append('<option value="'+f.id_fonction+'">'+escH(f.nom_fonction)+'</option>');
        });
    });
}
function loadUtilisateurs(){
    var idF=$('#filtre-util-fonction').val()||0;
    var $tbody=$('#tbl-utilisateurs tbody');
    $tbody.html('<tr><td colspan="9" class="tbl-loading"><i class="fas fa-spinner fa-spin"></i> Chargement...</td></tr>');
    $.get(AJAX,{entity:'utilisateurs',action:'list',id_fonction:idF},function(res){
        $tbody.empty();
        if(!res.success||!res.data||!res.data.length){
            $tbody.html('<tr><td colspan="9" style="text-align:center;color:#94a3b8;padding:24px">Aucun utilisateur</td></tr>');
            return;
        }
        res.data.forEach(function(r,i){$tbody.append(buildRow('utilisateurs',r,i+1));});
        // Réactiver la recherche texte
        var q=$('.tbl-search[data-table="utilisateurs"]').val();
        if(q) filterTableSearch('utilisateurs',q);
    });
}
function resetFiltresUtilisateurs(){$('#filtre-util-fonction').val('');loadUtilisateurs();}
function printUtilisateurs(){
    var idF=$('#filtre-util-fonction').val()||0;
    printTable('utilisateurs',{id_fonction:idF},'Utilisateurs',
        ['Login','Nom','Pr\u00e9noms','Contact','Fonction','R\u00f4le','Statut'],
        function(r){return [
            r.login_utilisateur||'',
            r.nom_utilisateur||'',
            r.prenoms_utilisateur||'',
            r.contacts_utilisateur||'',
            r.nom_fonction||r.fonction_utilisateur||'',
            r.role==='superadmin'?'Super Admin':'Utilisateur',
            r.actif==1?'Actif':'Inactif'
        ];});
}
function excelUtilisateurs(){
    var idF=$('#filtre-util-fonction').val()||0;
    exportExcel('utilisateurs',{id_fonction:idF},'Utilisateurs',
        ['Login','Nom','Prenoms','Contact','Fonction','Role','Statut'],
        function(r){return [
            r.login_utilisateur||'',
            r.nom_utilisateur||'',
            r.prenoms_utilisateur||'',
            r.contacts_utilisateur||'',
            r.nom_fonction||r.fonction_utilisateur||'',
            r.role==='superadmin'?'Super Admin':'Utilisateur',
            r.actif==1?'Actif':'Inactif'
        ];});
}
function importUtilisateursCSV(){
    var html='<div style="padding:8px">'
        +'<p style="color:#64748b;font-size:0.88rem;margin-bottom:12px">Format CSV attendu (avec en-t\u00eate) :</p>'
        +'<code style="background:#f1f5f9;padding:8px;border-radius:6px;display:block;font-size:0.8rem;margin-bottom:16px">'
        +'login,nom,prenoms,contact,mot_de_passe,role</code>'
        +'<p style="color:#64748b;font-size:0.82rem;margin-bottom:12px">'
        +'Valeurs role : <strong>utilisateur</strong> ou <strong>superadmin</strong><br>'
        +'Le mot de passe doit contenir au moins 6 caract\u00e8res.</p>'
        +'<input type="file" id="csv-import-file" accept=".csv" style="width:100%;padding:8px;border:1.5px dashed #94a3b8;border-radius:8px">'
        +'<div id="csv-import-result" style="margin-top:12px"></div>'
        +'</div>';
    $('#modal-title').html('<i class="fas fa-file-upload"></i> Importer des utilisateurs (CSV)');
    $('#modal-body').html(html);
    $('#modal-box').removeClass('modal-lg modal-sm modal-xl').addClass('modal-sm');
    $('#modal-save').show().html('<i class="fas fa-upload"></i> Importer').off('click').on('click',function(){
        var file=$('#csv-import-file')[0].files[0];
        if(!file){showToast('Choisissez un fichier CSV','error');return;}
        var reader=new FileReader();
        reader.onload=function(e){
            var lines=e.target.result.split(/\r?\n/).filter(function(l){return l.trim();});
            if(lines.length<2){showToast('Fichier vide ou sans donn\u00e9es','error');return;}
            var header=lines[0].toLowerCase().split(',').map(function(h){return h.trim().replace(/"/g,'');});
            var idxLogin=header.indexOf('login'),idxNom=header.indexOf('nom'),
                idxPre=header.indexOf('prenoms'),idxCon=header.indexOf('contact'),
                idxMdp=header.indexOf('mot_de_passe'),idxRole=header.indexOf('role');
            if(idxLogin<0||idxNom<0||idxPre<0||idxMdp<0){
                showToast('Colonnes manquantes : login, nom, prenoms, mot_de_passe requis','error');return;
            }
            var ok=0,errors=[];
            var rows=lines.slice(1);
            var total=rows.length;
            var done=0;
            rows.forEach(function(line){
                var cols=line.split(',').map(function(c){return c.trim().replace(/^"|"$/g,'');});
                var payload={
                    entity:'utilisateurs',action:'save',id:0,
                    login_utilisateur:cols[idxLogin]||'',
                    nom_utilisateur:cols[idxNom]||'',
                    prenoms_utilisateur:cols[idxPre]||'',
                    contacts_utilisateur:idxCon>=0?(cols[idxCon]||''):'',
                    mot_de_passe:cols[idxMdp]||'',
                    role:idxRole>=0&&cols[idxRole]==='superadmin'?'superadmin':'utilisateur',
                    actif:1, id_fonction:0
                };
                $.post(AJAX,payload,function(res){
                    if(res.success) ok++;
                    else errors.push((cols[idxLogin]||'?')+': '+res.message);
                }).always(function(){
                    done++;
                    if(done===total){
                        var msg='<div style="margin-top:8px"><strong>'+ok+' compte(s) cr\u00e9\u00e9(s)</strong>';
                        if(errors.length) msg+='<br><span style="color:#dc2626">'+errors.join('<br>')+'</span>';
                        msg+='</div>';
                        $('#csv-import-result').html(msg);
                        if(ok>0){loadUtilisateurs();loadDashboard();}
                    }
                });
            });
        };
        reader.readAsText(file,'UTF-8');
    });
    $('#modal-backdrop').addClass('show');
}
// ==================== SELECT HELPERS ====================
function loadHotelSelect(selectedId){
    $.get(AJAX,{entity:'sites_hotels',action:'select'},function(res){
        var $sel=$('#hotel-select');if(!$sel.length)return;
        $sel.empty().append('<option value="">\u2014 S\u00e9lectionner un h\u00f4tel \u2014</option>');
        if(res.success) res.data.forEach(function(h){$sel.append('<option value="'+h.id_hotel+'" '+(h.id_hotel==selectedId?'selected':'')+'>'+etoiles(h.nombre_etoiles)+' '+escH(h.nom_hotel)+'</option>');});
    });
}
function loadHotelSelectInto(selector,selectedId){
    $.get(AJAX,{entity:'sites_hotels',action:'select'},function(res){
        var $sel=$(selector);if(!$sel.length)return;
        $sel.find('option:not(:first)').remove();
        if(res.success) res.data.forEach(function(h){
            $sel.append('<option value="'+h.id_hotel+'" data-cap="'+(h.capacite_chambre||0)+'" '+(h.id_hotel==selectedId?'selected':'')+'>'+etoiles(h.nombre_etoiles)+' '+escH(h.nom_hotel)+'</option>');
        });
        // Après chargement : si déjà un hotel sélectionné et qu'on est dans le formulaire dc, recalculer
        if(selector==='#dc-hotel-select' && selectedId){
            setTimeout(function(){ recalcDcDispo(); },100);
        }
    });
}
function onDcHotelChange(sel){
    var opt=$(sel).find(':selected');
    var cap=parseInt(opt.data('cap'))||0;
    $('#dc-capacite').val(cap);
    recalcDcDispo();
}
function recalcDcDispo(exclId){
    var idH=parseInt($('#dc-hotel-select').val())||0;
    var date=$('#dc-date-input').val()||'';
    var $info=$('#dc-calcul-info');
    if(!idH){ $info.hide(); return; }
    $.get(AJAX,{entity:'disponibilite_chambre',action:'get_capacite',id_hotel:idH,date_dispo:date,excl_id:exclId||0},function(res){
        if(!res.success) return;
        var cap=res.data.capacite, occ=res.data.occupees, lib=res.data.disponibles;
        $('#dc-capacite').val(cap);
        $('#dc-occupees').val(occ);
        // Auto-remplir nb_chambres_dispo seulement si champ vide ou 0
        var cur=parseInt($('#dc-nb-dispo').val())||0;
        if(cur===0) $('#dc-nb-dispo').val(lib);
        // Bannière info
        var pct=cap>0?Math.round(occ/cap*100):0;
        var color=pct>=90?'#dc2626':pct>=60?'#d97706':'#16a34a';
        var bgColor=pct>=90?'#fef2f2':pct>=60?'#fffbeb':'#f0fdf4';
        var bdColor=pct>=90?'#fecaca':pct>=60?'#fcd34d':'#86efac';
        $info.show().css({background:bgColor,border:'1px solid '+bdColor,color:color})
            .html('<i class="fas fa-info-circle"></i> '
                +(date?'Le <strong>'+date+'</strong> — ':'')
                +'Capacit\u00e9: <strong>'+cap+'</strong> ch. &nbsp;|&nbsp; '
                +'D\u00e9j\u00e0 enregistr\u00e9: <strong>'+occ+'</strong> ch. &nbsp;|&nbsp; '
                +'<strong>'+lib+'</strong> chambre(s) libre(s)');
    });
}
function loadSalleSelect(selectedId,callback){
    $.get(AJAX,{entity:'salles',action:'select'},function(res){
        var $sel=$('#salle-select');if(!$sel.length)return;
        $sel.empty().append('<option value="">\u2014 S\u00e9lectionner \u2014</option>');
        if(res.success) res.data.forEach(function(s){var hotel=s.nom_hotel?' ('+s.nom_hotel+')':'';$sel.append('<option value="'+s.id_salle+'" data-cap="'+(s.capacite_salle||0)+'" data-hotel="'+escH(s.nom_hotel||'')+'" '+(s.id_salle==selectedId?'selected':'')+'>'+escH(s.nom_salle)+hotel+'</option>');});
        if(callback) callback();
    });
}
function loadZoneSelectInto(selector,selectedId){
    $.get(AJAX,{entity:'zones',action:'select'},function(res){
        var $sel=$(selector);if(!$sel.length)return;
        $sel.empty().append('<option value="">\u2014 S\u00e9lectionner une zone \u2014</option>');
        if(res.success)res.data.forEach(function(z){$sel.append('<option value="'+z.id_zone+'" '+(z.id_zone==selectedId?'selected':'')+'>'+escH(z.nom_zone)+'</option>');});
    });
}
function loadFonctionSelect(selectedId){
    $.get(AJAX,{entity:'fonctions',action:'select'},function(res){
        var $sel=$('#user-fonction-select');if(!$sel.length)return;
        $sel.find('option:not(:first)').remove();
        if(res.success)res.data.forEach(function(f){$sel.append('<option value="'+f.id_fonction+'" '+(f.id_fonction==selectedId?'selected':'')+'>'+escH(f.nom_fonction)+'</option>');});
    });
}
function loadZoneSelect(selectedId){
    $.get(AJAX,{entity:'zones',action:'select'},function(res){
        var $sel=$('#zone-select');if(!$sel.length)return;
        $sel.empty().append('<option value="">\u2014 S\u00e9lectionner une zone \u2014</option>');
        if(res.success) res.data.forEach(function(z){$sel.append('<option value="'+z.id_zone+'" '+(z.id_zone==selectedId?'selected':'')+'>'+escH(z.nom_zone)+'</option>');});
    });
}
function loadStructureSelect(selectedId){
    $.get(AJAX,{entity:'structures',action:'select'},function(res){
        var $sel=$('#struct-select');if(!$sel.length)return;
        $sel.empty().append('<option value="">\u2014 S\u00e9lectionner une structure \u2014</option>');
        if(res.success) res.data.forEach(function(s){$sel.append('<option value="'+s.id_structure+'" '+(s.id_structure==selectedId?'selected':'')+'>'+escH(s.raison_sociale)+'</option>');});
    });
}
function loadStatutSelect(selectedId){
    $.get(AJAX,{entity:'statuts',action:'select'},function(res){
        var $sel=$('#statut-select');if(!$sel.length)return;
        $sel.empty().append('<option value="">\u2014 S\u00e9lectionner un statut \u2014</option>');
        if(res.success) res.data.forEach(function(s){$sel.append('<option value="'+s.id_statut+'" '+(s.id_statut==selectedId?'selected':'')+'>'+escH(s.libelle_statut)+'</option>');});
    });
}

function loadHpSelect(selectedId){
    $.get(AJAX,{entity:'hotels_partenaires',action:'select'},function(res){
        var $sel=$('#hp-select');if(!$sel.length)return;
        $sel.find('option:not(:first)').remove();
        if(res.success) res.data.forEach(function(h){
            $sel.append('<option value="'+h.id_hotel_partenaire+'" '+(h.id_hotel_partenaire==selectedId?'selected':'')+'>'
                +etoiles(h.nombre_etoile)+' '+escH(h.nom_hotel_partenaire)+(h.ville?' ('+escH(h.ville)+')':'')+'</option>');
        });
        // Activer si selectedId (édition avec relogement existant) ou si reloger > 0
        var aReloger=parseInt($('#vente-nb-reloger').val())||0;
        if(selectedId||aReloger>0){
            $sel.prop('disabled',false).css({opacity:'1',cursor:'pointer',background:''});
        }
    });
}
function checkDispoChambreVente(){
    var idH=parseInt($('#vente-hotel-filter').val())||0;
    var deb=$('#vente-debut').val();
    var fin=$('#vente-fin').val();
    var $info=$('#vente-dispo-info');
    if(!idH||!deb||!fin){
        $info.hide();
        $('#vente-nb-chambres').val(0);
        updateRelogement();
        return;
    }
    // Utilise get_capacite : capacite_hotel - occupées = vraie disponibilité
    // On passe la date de début comme référence (ou on boucle si besoin)
    $.get(AJAX,{entity:'disponibilite_chambre',action:'get_capacite',id_hotel:idH,date_dispo:deb,excl_id:0},function(res){
        if(!res.success){ $info.hide(); return; }
        var cap=parseInt(res.data.capacite||0);
        var occ=parseInt(res.data.occupees||0);
        var lib=parseInt(res.data.disponibles||0);
        $('#vente-nb-chambres').val(lib);
        updateRelogement();
        var pct=cap>0?Math.round(occ/cap*100):0;
        var color=pct>=90?'#dc2626':pct>=60?'#d97706':'#16a34a';
        var bgColor=pct>=90?'#fef2f2':pct>=60?'#fffbeb':'#f0fdf4';
        var bdColor=pct>=90?'#fecaca':pct>=60?'#fcd34d':'#86efac';
        var label=pct>=90?'<strong>Complet</strong>':pct>=60?'<strong>Charg\u00e9</strong>':'<strong>Disponible</strong>';
        $info.show().css({background:bgColor,border:'1px solid '+bdColor,color:color})
            .html('<i class="fas fa-bed"></i> '
                +'Capacit\u00e9\u00a0: <strong>'+cap+'</strong> ch. &nbsp;|&nbsp; '
                +'Occup\u00e9es\u00a0: <strong>'+occ+'</strong> ch. &nbsp;|&nbsp; '
                +'Disponibles\u00a0: <strong>'+lib+'</strong> ch. &nbsp;&mdash;&nbsp; '+label);
    });
}
function updateRelogement(){
    var nbP=parseInt($('[name=nombre_participants]').val())||0;
    var nbC=parseInt($('#vente-nb-chambres').val())||0;
    // Personnes à reloger = participants - chambres disponibles (si négatif → 0, tout le monde est logé)
    var aReloger=Math.max(0,nbP-nbC);
    $('#vente-nb-reloger').val(aReloger);
    // Mise à jour du banner (seulement si on a des participants et des chambres)
    if(nbP>0&&nbC>0){
        var $info=$('#vente-dispo-info');
        if(aReloger>0){
            // Pas assez de chambres
            $info.show().css({background:'#fef2f2',border:'1px solid #fecaca',color:'#dc2626'})
                .html('<i class="fas fa-exclamation-triangle"></i> '
                    +nbP+' participant(s) — '+nbC+' chambre(s) dispo &nbsp;&rarr;&nbsp; '
                    +'<strong>'+aReloger+' personne(s) \u00e0 reloger</strong> dans un h\u00f4tel partenaire.');
        } else {
            // Capacité suffisante
            $info.show().css({background:'#f0fdf4',border:'1px solid #86efac',color:'#15803d'})
                .html('<i class="fas fa-check-circle"></i> '
                    +nbP+' participant(s) — '+nbC+' chambre(s) dispo &nbsp;&rarr;&nbsp; '
                    +'<strong>Capacit\u00e9 suffisante</strong>, aucun relogement n\u00e9cessaire.');
        }
    }
    // ── Activer/désactiver hp-select selon relogement ──
    var $hp=$('#hp-select');
    if($hp.length){
        if(aReloger>0){
            $hp.prop('disabled',false).css({opacity:'1',cursor:'pointer',background:''});
        } else {
            $hp.prop('disabled',true).val('').css({opacity:'0.45',cursor:'not-allowed',background:'#f1f5f9'});
        }
    }
}

function loadVenteHotelSelect(selHotel,selSalle){
    $.get(AJAX,{entity:'sites_hotels',action:'select'},function(res){
        var $sel=$('#vente-hotel-filter');if(!$sel.length)return;
        $sel.find('option:not(:first)').remove();
        if(res.success) res.data.forEach(function(h){$sel.append('<option value="'+h.id_hotel+'" '+(h.id_hotel==selHotel?'selected':'')+'>'+etoiles(h.nombre_etoiles)+' '+escH(h.nom_hotel)+'</option>');});
        loadVenteSalleSelect(selHotel||0,selSalle);
    });
}
function loadVenteSalleSelect(idHotel,selectedId){
    // Alias vers la nouvelle fonction avec feedback
    loadVenteSalleSelectAvecDispo(idHotel,selectedId);
}
function loadVenteSalleSelectAvecDispo(idHotel,selectedId){
    var deb=$('#vente-debut').val(),fin=$('#vente-fin').val();
    var $sel=$('#vente-salle-select');if(!$sel.length)return;
    var $banner=$('#vente-salle-dispo-banner');

    // Fonction interne : charger TOUTES les salles d'un hôtel (fallback)
    function chargerToutesSallesHotel(msgBanner,bannerCss,placeholder){
        $.get(AJAX,{entity:'salles',action:'select'},function(res2){
            $sel.prop('disabled',false).empty().append('<option value="">'+placeholder+'</option>');
            var sallesHotel=res2.success?res2.data.filter(function(s){return s.id_hotel==idHotel;}):[];
            if(sallesHotel.length){
                sallesHotel.forEach(function(s){
                    $sel.append('<option value="'+s.id_salle+'" data-cap="'+(s.capacite_salle||0)+'" data-hotel="'+escH(s.nom_hotel||'')+'" '+(s.id_salle==selectedId?'selected':'')+'>'+escH(s.nom_salle)+' ('+(s.capacite_salle||0)+' pers.)</option>');
                });
            } else {
                $sel.append('<option value="" disabled>\u2014 Aucune salle dans cet h\u00f4tel \u2014</option>');
            }
            $banner.show().css(bannerCss).html(msgBanner);
            if(selectedId) onVenteSalleChange($sel[0]);
            checkDispoChambreVente();
        });
    }

    if(idHotel&&deb&&fin){
        // ── Cas 1 : Hôtel + dates → vérification disponibilité ──
        $sel.empty().append('<option value="">\u2026 V\u00e9rification disponibilit\u00e9...</option>');
        $sel.prop('disabled',true);
        $banner.hide();
        var exclId=parseInt($('#vente-salle-select').data('excl-id'))||0;
        $.get(AJAX,{entity:'disponibilite_salles',action:'salles_disponibles',debut:deb,fin:fin,id_hotel:idHotel,excl_id:exclId},function(res){
            $sel.prop('disabled',false).empty();
            if(res.success&&res.data&&res.data.length){
                // ✅ Des salles sont disponibles sur cette période
                $sel.append('<option value="">\u2014 Salles disponibles (\u2713) \u2014</option>');
                res.data.forEach(function(s){
                    $sel.append('<option value="'+s.id_salle+'" data-cap="'+(s.capacite_salle||0)+'" data-hotel="'+escH(s.nom_hotel||'')+'" '+(s.id_salle==selectedId?'selected':'')+'>'+escH(s.nom_salle)+' ('+(s.capacite_salle||0)+' pers.)</option>');
                });
                $banner.show().css({background:'#f0fdf4',border:'1px solid #86efac',color:'#15803d'})
                    .html('<i class="fas fa-check-circle"></i> <strong>'+res.data.length+' salle(s) disponible(s)</strong> pour la p\u00e9riode du <strong>'+deb+'</strong> au <strong>'+fin+'</strong>.');
                if(selectedId) onVenteSalleChange($sel[0]);
                checkDispoChambreVente();
            } else {
                // ⚠️ 0 salle disponible = toutes bloquées OU aucun enregistrement
                // → Vérifier si la table dispo est vide pour cet hôtel/période
                $.get(AJAX,{entity:'disponibilite_salles',action:'list',date_debut:deb,date_fin:fin,id_hotel:idHotel},function(resCheck){
                    var hasRecords = resCheck.success && resCheck.data && resCheck.data.some(function(r){return r.etat && r.etat!=='Libre';});
                    if(hasRecords){
                        // ❌ Réservations actives : salles réellement bloquées
                        // Mais on charge quand même les salles pour permettre le choix
                        chargerToutesSallesHotel(
                            '<i class="fas fa-exclamation-triangle"></i> <strong>Attention :</strong> toutes les salles de ce site sont <strong>r\u00e9serv\u00e9es ou ferm\u00e9es</strong> du <strong>'+deb+'</strong> au <strong>'+fin+'</strong>. Vous pouvez n\u00e9anmoins s\u00e9lectionner une salle.',
                            {background:'#fef2f2',border:'1px solid #fecaca',color:'#dc2626'},
                            '\u2014 Toutes les salles (r\u00e9serv\u00e9es) \u2014'
                        );
                    } else {
                        // ✅ Aucun enregistrement = toutes libres par défaut
                        chargerToutesSallesHotel(
                            '<i class="fas fa-check-circle"></i> <strong>Aucune r\u00e9servation enregistr\u00e9e</strong> pour cette p\u00e9riode \u2014 toutes les salles sont <strong>disponibles par d\u00e9faut</strong>.',
                            {background:'#f0fdf4',border:'1px solid #86efac',color:'#15803d'},
                            '\u2014 Salles disponibles (par d\u00e9faut) \u2014'
                        );
                    }
                });
            }
        });
    } else if(idHotel&&(!deb||!fin)){
        // ── Cas 2 : Hôtel choisi mais dates manquantes ──
        // On charge quand même les salles de l'hôtel sans vérification dispo
        $sel.empty().append('<option value="">\u2026 Chargement des salles...</option>');
        $sel.prop('disabled',true);
        $.get(AJAX,{entity:'salles',action:'select'},function(res){
            $sel.prop('disabled',false).empty().append('<option value="">\u2014 S\u00e9lectionner une salle \u2014</option>');
            if(res.success){
                var sallesHotel=res.data.filter(function(s){return s.id_hotel==idHotel;});
                if(sallesHotel.length){
                    sallesHotel.forEach(function(s){
                        $sel.append('<option value="'+s.id_salle+'" data-cap="'+(s.capacite_salle||0)+'" data-hotel="'+escH(s.nom_hotel||'')+'" '+(s.id_salle==selectedId?'selected':'')+'>'+escH(s.nom_salle)+' ('+(s.capacite_salle||0)+' pers.)</option>');
                    });
                }
            }
            if(selectedId) onVenteSalleChange($sel[0]);
        });
        $banner.show().css({background:'#fffbeb',border:'1px solid #fcd34d',color:'#92400e'})
            .html('<i class="fas fa-exclamation-triangle"></i> <strong>P\u00e9riode non d\u00e9finie.</strong> Renseignez les dates pour v\u00e9rifier la disponibilit\u00e9 des salles.');
    } else if(!idHotel){
        // ── Cas 3 : Aucun hôtel → toutes les salles ──
        $banner.hide();
        $.get(AJAX,{entity:'salles',action:'select'},function(res){
            $sel.empty().append('<option value="">\u2014 S\u00e9lectionner une salle \u2014</option>');
            if(res.success){
                res.data.forEach(function(s){
                    $sel.append('<option value="'+s.id_salle+'" data-cap="'+(s.capacite_salle||0)+'" data-hotel="'+escH(s.nom_hotel||'')+'" '+(s.id_salle==selectedId?'selected':'')+'>'+escH(s.nom_salle)+'</option>');
                });
            }
            if(selectedId) onVenteSalleChange($sel[0]);
        });
    }
}
function onSalleChange(sel){
    var opt=$(sel).find(':selected');
    if(opt.val()){$('#salle-info-box').show().html('<strong>'+escH(opt.text())+'</strong> &nbsp;|&nbsp; Capacit\u00e9: <strong>'+(opt.data('cap')||'&mdash;')+' pers.</strong> &nbsp;|&nbsp; H\u00f4tel: <strong>'+(escH(opt.data('hotel'))||'&mdash;')+'</strong>');}
    else $('#salle-info-box').hide();
}
function onVenteSalleChange(sel){
    var opt=$(sel).find(':selected');
    if(opt.val()){$('#vente-salle-info').show().html('<i class="fas fa-door-open" style="color:#2563eb"></i> <strong>'+escH(opt.text())+'</strong> &nbsp;|&nbsp; Capacit\u00e9: <strong>'+(opt.data('cap')||'&mdash;')+' pers.</strong> &nbsp;|&nbsp; H\u00f4tel: <strong>'+(escH(opt.data('hotel'))||'&mdash;')+'</strong>');}
    else $('#vente-salle-info').hide();
}

// ==================== RENDEZ-VOUS FILTRES ====================
function initFiltresRdv(){
    var $sel=$('#filtre-rdv-agent');
    if($sel.length){
        $.get(AJAX,{entity:'utilisateurs',action:'list'},function(res){
            $sel.find('option:not(:first)').remove();
            if(res.success) res.data.forEach(function(u){
                $sel.append('<option value="'+u.id_utilisateur+'">'+escH((u.nom_utilisateur||'')+' '+(u.prenoms_utilisateur||''))+'</option>');
            });
            loadRendezVous();
        }).fail(function(){ loadRendezVous(); });
    } else {
        loadRendezVous();
    }
}
function loadRendezVous(){
    var deb=$('#filtre-rdv-debut').val()||'';
    var fin=$('#filtre-rdv-fin').val()||'';
    var agent=parseInt($('#filtre-rdv-agent').val())||0;
    var $tbody=$('#tbl-rendezvous tbody');
    $tbody.html('<tr><td colspan="20" style="text-align:center;padding:30px;color:#94a3b8"><i class="fas fa-spinner fa-spin"></i> Chargement...</td></tr>');
    $.ajax({
        url:AJAX, type:'GET', cache:false,
        data:{entity:'rendezvous',action:'list',date_debut:deb,date_fin:fin,id_agent:agent,_t:Date.now()},
        success:function(res){if(res.success)renderTable('rendezvous',res.data||[]);else showToast(res.message,'error');},
        error:function(){showToast('Erreur chargement RDV','error');}
    });
}
function resetFiltresRdv(){$('#filtre-rdv-debut,#filtre-rdv-fin').val('');$('#filtre-rdv-agent').val('');loadRendezVous();}

// ==================== VISITES FILTRES ====================
function initFiltresVisites(){
    var doneZones=false,doneAgents=true;
    function tryLoad(){if(doneZones&&doneAgents)loadVisites();}
    $.get(AJAX,{entity:'zones',action:'select'},function(res){
        var $sel=$('#filtre-visite-zone');$sel.find('option:not(:first)').remove();
        if(res.success)res.data.forEach(function(z){$sel.append('<option value="'+z.id_zone+'">'+escH(z.nom_zone)+'</option>');});
        doneZones=true;tryLoad();
    }).fail(function(){doneZones=true;tryLoad();});
    if($('#filtre-visite-agent').length){
        doneAgents=false;
        $.get(AJAX,{entity:'utilisateurs',action:'list'},function(res){
            var $sel=$('#filtre-visite-agent');$sel.find('option:not(:first)').remove();
            if(res.success) res.data.forEach(function(u){
                $sel.append('<option value="'+u.id_utilisateur+'">'+escH((u.nom_utilisateur||'')+' '+(u.prenoms_utilisateur||''))+'</option>');
            });
            doneAgents=true;tryLoad();
        }).fail(function(){doneAgents=true;tryLoad();});
    }
}
function loadVisites(){
    var deb=$('#filtre-visite-debut').val();
    var fin=$('#filtre-visite-fin').val();
    var zone=$('#filtre-visite-zone').val()||0;
    var $tbody=$('#tbl-visites tbody');
    $tbody.html('<tr><td colspan="20" style="text-align:center;padding:30px;color:#94a3b8"><i class="fas fa-spinner fa-spin"></i> Chargement...</td></tr>');
    var agent=parseInt($('#filtre-visite-agent').val())||0;
    $.get(AJAX,{entity:'visites',action:'list',date_debut:deb,date_fin:fin,id_zone:zone,id_agent:agent},function(res){
        if(res.success)renderTable('visites',res.data||[]);else showToast(res.message,'error');
    });
}
function resetFiltresVisites(){$('#filtre-visite-debut,#filtre-visite-fin').val('');$('#filtre-visite-zone,#filtre-visite-agent').val('');loadVisites();}


// -- CSV Visites --
function getVisitesParams(){return {date_debut:$('#filtre-visite-debut').val(),date_fin:$('#filtre-visite-fin').val(),id_zone:$('#filtre-visite-zone').val()||0,id_agent:parseInt($('#filtre-visite-agent').val())||0};}
function csvVisites(){
    $.get(AJAX,Object.assign({entity:'visites',action:'list'},getVisitesParams()),function(res){
        if(!res.success){showToast(res.message||'Erreur','error');return;}
        var rows=res.data||[];
        if(!rows.length){showToast('Aucune donn\u00e9e.','warning');return;}
        var h=['Date','Zone','Raison Sociale','Forme Jur.','Localisation','Tel Fixe','Tel Mobile','Email','Interlocuteur','Contact','Fonction','Type Client','Agent'];
        var lines=[h.join(',')];
        rows.forEach(function(r){
            var c=[r.date_visite||'',r.nom_zone||'',r.raison_sociale||'',r.forme_juridique||'',r.localisation||'',r.telephone_fixe||'',r.telephone_mobile||'',r.adresse_mail||'',r.nom_interlocuteur||'',r.contact_interlocuteur||'',r.fonction_interlocuteur||'',r.type_client||'',(r.nom_utilisateur||'')+' '+(r.prenoms_utilisateur||'')];
            lines.push(c.map(function(x){return '"'+String(x).replace(/"/g,'""')+'"';}).join(','));
        });
        var blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});
        var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Visites_'+new Date().toISOString().slice(0,10)+'.csv';a.click();
    });
}
// ==================== DISPO CHAMBRE FILTRES ====================
function initFiltresDispoChambre(){
    $.get(AJAX,{entity:'sites_hotels',action:'select'},function(res){
        var $s=$('#filtre-dc-hotel');$s.find('option:not(:first)').remove();
        if(res.success)res.data.forEach(function(h){$s.append('<option value="'+h.id_hotel+'">'+escH(h.nom_hotel)+'</option>');});
    });
    loadDispoDuJour();
}
function toggleDispoDuJour(){
    var $w=$('#dc-dispo-jour-wrap'),$c=$('#dc-dispo-jour-chevron');
    $w.slideToggle(200);
    $c.css('transform',$c.css('transform')==='none'||$c.css('transform').includes('matrix(1')?'rotate(180deg)':'none');
}
function loadDispoDuJour(){
    var dateStr=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    $('#dc-dispo-jour-date').text(dateStr.charAt(0).toUpperCase()+dateStr.slice(1));
    $.get(AJAX,{entity:'disponibilite_chambre',action:'dispo_du_jour'},function(res){
        var $box=$('#dc-dispo-jour-body');
        if(!$box.length) return;
        if(!res.success||!res.data||!res.data.length){
            $box.html('<p style="color:#94a3b8;text-align:center;padding:12px"><i class="fas fa-info-circle"></i> Aucun h\u00f4tel configur\u00e9.</p>');
            return;
        }
        var today=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
        var html='';
        var totalCap=0,totalOcc=0,totalLib=0;
        res.data.forEach(function(h){
            var cap=parseInt(h.capacite_chambre||0);
            var occ=parseInt(h.occupees||0);
            var lib=parseInt(h.disponibles||0);
            totalCap+=cap; totalOcc+=occ; totalLib+=lib;
            var pct=cap>0?Math.round(occ/cap*100):0;
            var color=pct>=90?'#dc2626':pct>=60?'#f59e0b':'#16a34a';
            var bg=pct>=90?'#fef2f2':pct>=60?'#fffbeb':'#f0fdf4';
            var label=pct>=90?'Complet':pct>=60?'Charg\u00e9':'Disponible';
            html+='<div style="background:'+bg+';border:1px solid '+color+'33;border-radius:10px;padding:14px 16px;display:flex;align-items:center;gap:14px">'
                +'<div style="flex:1">'
                  +'<div style="font-weight:700;font-size:0.92rem;color:#1e293b">'+etoiles(h.nombre_etoiles||0)+' '+escH(h.nom_hotel)+'</div>'
                  +'<div style="margin-top:6px;height:8px;background:#e2e8f0;border-radius:4px">'
                    +'<div style="width:'+pct+'%;height:100%;background:'+color+';border-radius:4px;transition:width .4s"></div>'
                  +'</div>'
                +'</div>'
                +'<div style="display:flex;gap:16px;text-align:center;min-width:200px">'
                  +'<div><div style="font-size:1.3rem;font-weight:800;color:#1e40af">'+cap+'</div><div style="font-size:0.7rem;color:#64748b;text-transform:uppercase">Capacit\u00e9</div></div>'
                  +'<div><div style="font-size:1.3rem;font-weight:800;color:#dc2626">'+occ+'</div><div style="font-size:0.7rem;color:#64748b;text-transform:uppercase">Occup\u00e9es</div></div>'
                  +'<div><div style="font-size:1.3rem;font-weight:800;color:'+color+'">'+lib+'</div><div style="font-size:0.7rem;color:#64748b;text-transform:uppercase">Disponibles</div></div>'
                  +'<div><span style="background:'+color+';color:#fff;padding:3px 10px;border-radius:20px;font-size:0.72rem;font-weight:700">'+label+'</span></div>'
                +'</div>'
              +'</div>';
        });
        // Ligne totaux
        var totPct=totalCap>0?Math.round(totalOcc/totalCap*100):0;
        html+='<div style="background:#f8fafc;border:2px solid #1e40af;border-radius:10px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center">'
            +'<strong style="color:#1e40af"><i class="fas fa-calculator"></i> TOTAL — '+today+'</strong>'
            +'<div style="display:flex;gap:20px;text-align:center">'
            +'<div><div style="font-size:1.2rem;font-weight:800;color:#1e40af">'+totalCap+'</div><div style="font-size:0.7rem;color:#64748b">Capacit\u00e9</div></div>'
            +'<div><div style="font-size:1.2rem;font-weight:800;color:#dc2626">'+totalOcc+'</div><div style="font-size:0.7rem;color:#64748b">Occup\u00e9es</div></div>'
            +'<div><div style="font-size:1.2rem;font-weight:800;color:#16a34a">'+totalLib+'</div><div style="font-size:0.7rem;color:#64748b">Disponibles</div></div>'
            +'<div><div style="font-size:1.2rem;font-weight:800;color:#64748b">'+totPct+'%</div><div style="font-size:0.7rem;color:#64748b">Occup.</div></div>'
            +'</div></div>';
        $box.html(html);
    });
}
function loadDispoChambre(){
    loadTable('disponibilite_chambre',{date_debut:$('#filtre-dc-debut').val(),date_fin:$('#filtre-dc-fin').val(),id_hotel:$('#filtre-dc-hotel').val()||0});
    loadDispoDuJour();
}
function resetFiltresDispoChambre(){$('#filtre-dc-debut,#filtre-dc-fin').val('');$('#filtre-dc-hotel').val('');loadDispoChambre();}
function printDispoChambre(){
    var deb=$('#filtre-dc-debut').val(),fin=$('#filtre-dc-fin').val(),idH=$('#filtre-dc-hotel').val()||0;
    $.get(AJAX,{entity:'disponibilite_chambre',action:'list',date_debut:deb,date_fin:fin,id_hotel:idH},function(res){
        if(!res.success){showToast(res.message,'error');return;}
        var rows=res.data||[];
        var hotelNom=idH>0?$('#filtre-dc-hotel option:selected').text():'Tous les h\u00f4tels';
        var periode=(deb||'...')+' au '+(fin||'...');
        var lignes='';
        rows.forEach(function(r,i){
            lignes+='<tr style="'+(i%2===0?'background:#f8fafc':'')+'"><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0">'+(i+1)+'</td>'
                +'<td style="padding:8px 12px;border-bottom:1px solid #e2e8f0">'+escH(r.date_dispo||'')+'</td>'
                +'<td style="padding:8px 12px;border-bottom:1px solid #e2e8f0"><strong>'+escH(r.nom_hotel||'')+'</strong></td>'
                +'<td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:center;font-size:1.1rem;font-weight:700;color:#1d4ed8">'+r.nb_chambres_dispo+'</td>'
                +'</tr>';
        });
        if(!lignes) lignes='<tr><td colspan="4" style="padding:16px;text-align:center;color:#94a3b8">Aucun enregistrement</td></tr>';
        var w=window.open('','_blank','width=820,height=620');
        w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Disponibilit\u00e9 Chambres</title>'
            +'<style>body{font-family:Arial,sans-serif;padding:24px;color:#1e293b}h2{color:#1e40af;margin-bottom:4px}'
            +'p.sub{color:#64748b;margin:0 0 16px}table{width:100%;border-collapse:collapse;font-size:0.92rem}'
            +'th{background:#1e40af;color:#fff;padding:10px 12px;text-align:left;font-weight:600}'
            +'@media print{.no-print{display:none}}</style></head><body>'
            +'<h2>Disponibilit\u00e9 des Chambres</h2>'
            +'<p class="sub">H\u00f4tel : <strong>'+hotelNom+'</strong> &nbsp;&mdash;&nbsp; P\u00e9riode : '+periode+'</p>'
            +'<div class="no-print" style="margin-bottom:16px">'
            +'<button onclick="window.print()" style="padding:8px 20px;background:#1d4ed8;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:0.9rem">\uD83D\uDDA8 Imprimer / PDF</button></div>'
            +'<table><thead><tr><th>#</th><th>Date</th><th>Site H\u00f4tel</th><th>Chambres Disponibles</th></tr></thead><tbody>'
            +lignes+'</tbody></table>'
            +'<p style="margin-top:20px;color:#94a3b8;font-size:0.8rem">Imprim\u00e9 le '+new Date().toLocaleDateString('fr-FR')+'</p>'
            +'</body></html>');
        w.document.close();
    });
}

// ==================== DISPONIBILITES SALLES SEARCH ====================
function chercheSallesDisponibles(debut,fin,idHotel,exclId,selectedSalleId){
    var $box=$('#dispo-salles-box');
    $box.html('<div style="padding:10px;color:#64748b"><i class="fas fa-spinner fa-spin"></i> Recherche...</div>');
    $.get(AJAX,{entity:'disponibilite_salles',action:'salles_disponibles',date_debut:debut,date_fin:fin,id_hotel:idHotel||0,excl_id:exclId||0},function(res){
        if(!res.success){showToast(res.message,'error');$box.html('');return;}
        var salles=res.data||[];
        if(!salles.length){$box.html('<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px;color:#dc2626;font-weight:500"><i class="fas fa-times-circle"></i> Aucune salle disponible pour cette p\u00e9riode.</div><input type="hidden" name="id_salle" id="dispo-id-salle" value="">');return;}
        var html='<div style="margin-bottom:6px;font-weight:600;color:#374151;font-size:0.85rem"><i class="fas fa-check-circle" style="color:#16a34a"></i> '+salles.length+' salle(s) disponible(s) \u2014 cliquez pour s\u00e9lectionner</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px" id="salles-grid">';
        salles.forEach(function(s){var sel=s.id_salle==selectedSalleId;html+='<div class="salle-card'+(sel?' selected':'')+'" data-id="'+s.id_salle+'" onclick="selectSalleCard(this,'+s.id_salle+')">'+'<div style="font-weight:700;font-size:0.9rem">'+escH(s.nom_salle)+'</div>'+(s.capacite_salle?'<div style="font-size:0.78rem;color:#64748b;margin-top:3px"><i class="fas fa-users"></i> '+s.capacite_salle+' pers.</div>':'')+(s.nom_hotel?'<div style="font-size:0.73rem;color:#2563eb;margin-top:2px"><i class="fas fa-hotel"></i> '+escH(s.nom_hotel)+'</div>':'')+'</div>';});
        html+='</div><input type="hidden" name="id_salle" id="dispo-id-salle" value="'+(selectedSalleId||'')+'">';
        $box.html(html);
    });
}
function selectSalleCard(el,id){$('#salles-grid .salle-card').removeClass('selected');$(el).addClass('selected');$('#dispo-id-salle').val(id);}
function autoFillDateFields(dateVal){if(!dateVal)return;var d=new Date(dateVal+'T00:00:00');var soy=new Date(d.getFullYear(),0,1);$('#dispo-semaine').val(Math.ceil(((d-soy)/86400000+soy.getDay()+1)/7));$('#dispo-mois').val(d.getMonth()+1);$('#dispo-annee').val(d.getFullYear());}

// ==================== FICHE DETAIL ====================
function viewStructure(d){
    function row(lbl,val){return '<div class="detail-item"><div class="detail-label">'+lbl+'</div><div class="detail-value">'+(val||'&mdash;')+'</div></div>';}
    function sec(ico,lbl){return '<div class="detail-section"><i class="fas '+ico+'"></i> '+lbl+'</div>';}
    var tcB=tcBadge(d.type_client);var fjB=fjBadge(d.forme_juridique);
    var html='<div class="detail-grid">'
        +sec('fa-building','Identification')
        +row('Raison Sociale','<strong>'+v(d.raison_sociale)+'</strong>')
        +row('Forme Juridique',fjB)+row('N\u00b0 RC',v(d.registre_commerce))+row('N\u00b0 CC',v(d.num_compte_contribuable))
        +row('Type Client',tcB)
        +sec('fa-map-marker-alt','Localisation')
        +row('Zone',d.nom_zone?'<span style="background:#ede9fe;color:#7c3aed;padding:2px 8px;border-radius:10px;font-size:0.8rem;font-weight:600">'+v(d.nom_zone)+'</span>':'&mdash;')
        +row('Localisation',v(d.localisation))+row('Adresse Postale',v(d.adresse_postale))
        +sec('fa-phone','Contacts')
        +row('T\u00e9l. Fixe',v(d.telephone_fixe))+row('T\u00e9l. Mobile',v(d.telephone_mobile))+row('Email',v(d.adresse_mail))
        +sec('fa-user-tie','Interlocuteur')
        +row('Nom & Pr\u00e9noms',v(d.nom_interlocuteur))+row('Contact Perso',v(d.contact_interlocuteur))+row('Fonction',v(d.fonction_interlocuteur))
        +sec('fa-briefcase','Commercial')
        +row('Mode Paiement',v(d.mode_paiement))+row('D\u00e9lai Paiement',v(d.delai_paiement))
        +'<div class="detail-item" style="grid-column:1/-1">'+row('Produits & Services',v(d.produits_services))+'</div>'
        +'<div class="detail-item" style="grid-column:1/-1">'+row('Conditions Particuli\u00e8res',v(d.conditions_particulieres))+'</div>'
        +'<div class="detail-item" style="grid-column:1/-1">'+row('Observations',v(d.observations))+'</div>'
        +'</div>';
    openViewModal('Fiche Structure \u2014 '+v(d.raison_sociale),'fa-building',html,'modal-xl');
}

function viewVente(d){
    function row(lbl,val){return '<div class="detail-item"><div class="detail-label">'+lbl+'</div><div class="detail-value">'+(val||'&mdash;')+'</div></div>';}
    function sec(ico,lbl){return '<div class="detail-section"><i class="fas '+ico+'"></i> '+lbl+'</div>';}
    var statBadge=d.libelle_statut?'<span class="status-badge" style="background:'+(d.couleur||'#6c757d')+'">'+v(d.libelle_statut)+'</span>':'&mdash;';
    var html='<div class="detail-grid">'
        +sec('fa-building','Structure cliente')
        +row('Raison Sociale','<strong>'+v(d.raison_sociale||'&mdash;')+'</strong>')
        +row('Statut',statBadge)
        +sec('fa-calendar-alt','P\u00e9riode')
        +row('Date D\u00e9but',d.periode_debut)+row('Date Fin',d.periode_fin)
        +sec('fa-hotel','H\u00f4tel & Salle')
        +row('H\u00f4tel',v(d.nom_hotel))+row('Salle','<strong>'+v(d.nom_salle)+'</strong>')+row('Capacit\u00e9',(d.capacite_salle||'&mdash;')+' pers.')
        +sec('fa-user','Point Focal')
        +row('Nom',v(d.nom_point_focal))+row('Pr\u00e9noms',v(d.prenom_point_focal))+row('Contact 1',v(d.contact1))+row('Contact 2',v(d.contact2))
        +row('Nb Participants',(d.nombre_participants||0)+' pers.')
        +'</div>';
    openViewModal('Fiche Vente','fa-euro-sign',html,'modal-lg');
}
function viewZone(d){
    var html='<div class="detail-grid"><div class="detail-item col-full"><div class="detail-label">Nom de la Zone</div><div class="detail-value" style="font-size:1.1rem;font-weight:700">'+v(d.nom_zone)+'</div></div><div class="detail-item col-full"><div class="detail-label">Description</div><div class="detail-value">'+v(d.description_zone||'&mdash;')+'</div></div></div>';
    openViewModal('Zone \u2014 '+v(d.nom_zone),'fa-map-marked-alt',html,'modal-sm');
}
function viewVisite(id){
    $.get(AJAX,{entity:'visites',action:'get',id:id},function(res){
        if(!res.success)return showToast('Introuvable.','error');
        var d=res.data;
        function row(lbl,val){return '<div class="detail-item"><div class="detail-label">'+lbl+'</div><div class="detail-value">'+(val||'&mdash;')+'</div></div>';}
        function sec(ico,lbl){return '<div class="detail-section"><i class="fas '+ico+'"></i> '+lbl+'</div>';}
        var html='<div class="detail-grid">'+sec('fa-calendar-day','Visite')+row('Date',d.date_visite)+row('Heure',d.heure_visite)+sec('fa-building','Entreprise')+row('Raison Sociale','<strong>'+v(d.raison_sociale)+'</strong>')+row('Forme Juridique',v(d.forme_juridique))+row('N\u00b0 RC',v(d.registre_commerce))+row('N\u00b0 CC',v(d.num_compte_contribuable))+row('T\u00e9l. Fixe',v(d.telephone_fixe))+row('T\u00e9l. Mobile',v(d.telephone_mobile))+row('Email',v(d.adresse_mail))+sec('fa-user-tie','Interlocuteur')+row('Nom',v(d.nom_interlocuteur))+row('Contact',v(d.contact_interlocuteur))+row('Fonction',v(d.fonction_interlocuteur))+sec('fa-briefcase','Commercial')+row('Type Client',tcBadge(d.type_client))+row('Mode Paiement',v(d.mode_paiement))+'<div class="detail-item" style="grid-column:1/-1">'+row('Produits & Services',v(d.produits_services))+'</div>'+'<div class="detail-item" style="grid-column:1/-1">'+row('Observations',v(d.observations))+'</div>'+'</div>';
        openViewModal('Visite \u2014 '+v(d.raison_sociale),'fa-eye',html,'modal-lg');
    });
}


// ==================== EXPORT / PRINT ====================

function exportExcel(entity,params,filename,headers,rowFn){
    var qp=Object.assign({entity:entity,action:'list'},params||{});
    $.get(AJAX,qp,function(res){
        if(!res.success){showToast(res.message||'Erreur','error');return;}
        var rows=res.data||[];
        if(!rows.length){showToast('Aucune donnée à exporter.','warning');return;}
        var csv=headers.join('\t')+'\n';
        rows.forEach(function(r){csv+=rowFn(r).join('\t')+'\n';});
        var blob=new Blob(['\uFEFF'+csv],{type:'text/tab-separated-values;charset=utf-8;'});
        var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename+'.xls';a.click();
    });
}

function printTable(entity,params,title,headers,rowFn){
    var qp=Object.assign({entity:entity,action:'list'},params||{});
    $.get(AJAX,qp,function(res){
        if(!res.success){showToast(res.message||'Erreur','error');return;}
        var rows=res.data||[];
        var lignes='';
        rows.forEach(function(r,i){
            var cells=rowFn(r).map(function(c){return '<td style="padding:7px 10px;border-bottom:1px solid #e2e8f0">'+c+'</td>';}).join('');
            lignes+='<tr style="'+(i%2===0?'background:#f8fafc':'')+'">'+'<td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;color:#94a3b8">'+(i+1)+'</td>'+cells+'</tr>';
        });
        if(!lignes) lignes='<tr><td colspan="'+(headers.length+1)+'" style="padding:14px;text-align:center;color:#94a3b8">Aucun enregistrement</td></tr>';
        var ths='<th style="padding:9px 10px;background:#1e40af;color:#fff;text-align:left">#</th>'+headers.map(function(h){return '<th style="padding:9px 10px;background:#1e40af;color:#fff;text-align:left">'+h+'</th>';}).join('');
        var w=window.open('','_blank','width=1000,height=700');
        w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>'+title+'</title>'
            +'<style>body{font-family:Arial,sans-serif;padding:24px;color:#1e293b;font-size:0.88rem}'
            +'table{width:100%;border-collapse:collapse}@page{size:A4;margin:12mm}'
            +'@media print{.no-print{display:none}body{padding:10px}}</style></head><body>'
            +printHeader(title,'')
            +'<div class="no-print" style="margin-bottom:14px"><button onclick="window.print()" style="padding:8px 20px;background:#1d4ed8;color:#fff;border:none;border-radius:6px;cursor:pointer">\uD83D\uDDA8 Imprimer / PDF</button></div>'
            +'<table><thead><tr>'+ths+'</tr></thead><tbody>'+lignes+'</tbody></table>'
            +'</body></html>');
        w.document.close();
    });
}

// ── Hôtels Partenaires ──────────────────────────────────────────────────────
function initFiltresHp(){
    $.get(AJAX,{entity:'hotels_partenaires',action:'select'},function(res){
        var $v=$('#filtre-hp-ville'),$q=$('#filtre-hp-quartier');
        if(!$v.length) return;
        var villes={},quartiers={};
        if(res.success) res.data.forEach(function(h){
            if(h.ville) villes[h.ville]=1;
            if(h.quartier) quartiers[h.quartier]=1;
        });
        Object.keys(villes).sort().forEach(function(vi){$v.append('<option value="'+vi+'">'+escH(vi)+'</option>');});
        Object.keys(quartiers).sort().forEach(function(q){$q.append('<option value="'+q+'">'+escH(q)+'</option>');});
    });
}
function loadHotelsPartenaires(){
    var p=getHpParams();
    var $tbody=$('#tbl-hotels_partenaires tbody');
    $tbody.html('<tr><td colspan="8" class="tbl-loading"><i class="fas fa-spinner fa-spin"></i> Chargement...</td></tr>');
    $.get(AJAX,$.extend({entity:'hotels_partenaires',action:'list'},p),function(res){
        $tbody.empty();
        if(!res.success||!res.data||!res.data.length){
            $tbody.html('<tr><td colspan="8" style="text-align:center;color:#94a3b8;padding:24px">Aucun h\u00f4tel partenaire</td></tr>');
            return;
        }
        res.data.forEach(function(r,i){
            $tbody.append('<tr>'
                +'<td>'+(i+1)+'</td>'
                +'<td><strong>'+escH(r.nom_hotel_partenaire||'')+'</strong></td>'
                +'<td>'+etoiles(r.nombre_etoile)+'</td>'
                +'<td>'+(escH(r.ville||'')||'&mdash;')+'</td>'
                +'<td>'+(escH(r.quartier||'')||'&mdash;')+'</td>'
                +'<td>'+(r.nombre_de_chambre||0)+' ch.</td>'
                +'<td>'+(escH(r.contact1||'')||'&mdash;')+'</td>'
                +'<td>'+actionBtns('hotels_partenaires',r.id_hotel_partenaire)+'</td>'
                +'</tr>');
        });
    });
}
function getHpParams(){return {ville:$('#filtre-hp-ville').val()||'',quartier:$('#filtre-hp-quartier').val()||''};}
function resetFiltresHp(){$('#filtre-hp-ville,#filtre-hp-quartier').val('');loadHotelsPartenaires();}
function printHotelsPartenaires(){
    printTable('hotels_partenaires',getHpParams(),'H\u00f4tels Partenaires',
        ['Nom H\u00f4tel','\u00c9toiles','Ville','Quartier','Chambres','T\u00e9l. Fixe','Contact 1','Adresse Mail'],
        function(r){return [r.nom_hotel_partenaire||'',r.nombre_etoile||1,r.ville||'',r.quartier||'',r.nombre_de_chambre||0,r.telephone_fixe||'',r.contact1||'',r.adresse_mail||''];});
}
function excelHotelsPartenaires(){
    exportExcel('hotels_partenaires',getHpParams(),'Hotels_Partenaires',
        ['Nom Hotel','Etoiles','Ville','Quartier','Nb Chambres','Tel Fixe','Contact 1','Contact 2','Adresse Mail'],
        function(r){return [r.nom_hotel_partenaire||'',r.nombre_etoile||1,r.ville||'',r.quartier||'',r.nombre_de_chambre||0,r.telephone_fixe||'',r.contact1||'',r.contact2||'',r.adresse_mail||''];});
}

// ── Disponibilité Salles ─────────────────────────────────────────────────────
function getDispoSallesParams(){return {date_debut:$('#filtre-dispo-debut').val(),date_fin:$('#filtre-dispo-fin').val(),id_hotel:$('#filtre-dispo-hotel').val()||0,etat:$('#filtre-dispo-etat').val()||''};}
function printDispoSalles(){
    printTable('disponibilite_salles',getDispoSallesParams(),'Disponibilit\u00e9 des Salles',
        ['Salle','Capacit\u00e9','H\u00f4tel','Date D\u00e9but','Date Fin','\u00c9tat','\u00c9tat du Jour'],
        function(r){return [escH(r.nom_salle||''),(r.capacite_salle||'\u2014')+' pers.',escH(r.nom_hotel||''),r.date_debut||'',r.date_fin||'',r.etat||'',r.etat_du_jour||'Libre'];});
}
function pdfDispoSalles(){
    var params=getDispoSallesParams();
    var qp=Object.assign({entity:'disponibilite_salles',action:'list'},params);
    $.get(AJAX,qp,function(res){
        if(!res.success){showToast(res.message||'Erreur','error');return;}
        var rows=res.data||[];
        var today=new Date().toLocaleDateString('fr-FR');
        var etatColorMap={'Libre':'#16a34a','Reservee':'#dc2626','Fermee pour Travaux':'#d97706','Hors Service':'#6b7280'};
        var etatLabelMap={'Libre':'Libre','Reservee':'Réservée','Fermee pour Travaux':'Fermée Travaux','Hors Service':'Hors Service'};
        function badge(val){var c=etatColorMap[val]||'#6c757d',l=etatLabelMap[val]||val;return '<span style="background:'+c+';color:#fff;padding:2px 8px;border-radius:10px;font-size:0.78rem;font-weight:600;white-space:nowrap">'+l+'</span>';}
        var lignes='';
        rows.forEach(function(r,i){
            lignes+='<tr style="'+(i%2===0?'background:#f8fafc':'')+'">'
                +'<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0">'+(i+1)+'</td>'
                +'<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0"><strong>'+(r.nom_salle||'')+'</strong></td>'
                +'<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0">'+(r.capacite_salle||'')+'</td>'
                +'<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0">'+(r.nom_hotel||'')+'</td>'
                +'<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0">'+(r.date_debut||'')+'</td>'
                +'<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0">'+(r.date_fin||'')+'</td>'
                +'<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0">'+badge(r.etat||'Libre')+'</td>'
                +'<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0">'+badge(r.etat_du_jour||'Libre')+'</td>'
                +'</tr>';
        });
        if(!lignes) lignes='<tr><td colspan="8" style="padding:14px;text-align:center;color:#94a3b8">Aucun enregistrement</td></tr>';
        var filtresInfo=[];
        if(params.date_debut) filtresInfo.push('Du '+params.date_debut);
        if(params.date_fin)   filtresInfo.push('Au '+params.date_fin);
        if(params.etat)       filtresInfo.push('État : '+(etatLabelMap[params.etat]||params.etat));
        var subtitle=filtresInfo.length?filtresInfo.join(' | '):'Tous les enregistrements';
        var ths=['#','Salle','Capacité','Hôtel','Date Début','Date Fin','État','État du jour']
            .map(function(h){return '<th style="padding:8px;background:#1e40af;color:#fff;text-align:left;font-size:0.82rem">'+h+'</th>';}).join('');
        var w=window.open('','_blank','width=1100,height=750');
        w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Disponibilité des Salles</title>'
            +'<style>body{font-family:Arial,sans-serif;padding:20px;color:#1e293b;font-size:0.85rem}'
            +'table{width:100%;border-collapse:collapse}'
            +'@page{size:A4 landscape;margin:10mm}'
            +'@media print{.no-print{display:none}body{padding:6px}}</style></head><body>'
            +printHeader('Disponibilité des Salles',subtitle)
            +'<div class="no-print" style="margin-bottom:12px;display:flex;align-items:center;gap:12px">'
            +'<button onclick="window.print()" style="padding:8px 22px;background:#dc2626;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;font-size:0.9rem">Exporter en PDF</button>'
            +'<span style="font-size:0.8rem;color:#64748b">Choisissez "Enregistrer en PDF" dans la boîte de dialogue d&apos;impression</span></div>'
            +'<table><thead><tr>'+ths+'</tr></thead><tbody>'+lignes+'</tbody></table>'
            +'<div style="margin-top:14px;font-size:0.75rem;color:#94a3b8;text-align:right">Généré le '+today+' — '+rows.length+' enregistrement(s)</div>'
            +'</body></html>');
        w.document.close();
    });
}

// ── Structures ───────────────────────────────────────────────────────────────
function getStructuresParams(){return {id_zone:$('#filtre-struct-zone').val()||0,type_client:$('#filtre-struct-tc').val()||''};}
function printStructures(){
    printTable('structures',getStructuresParams(),'Structures',
        ['Raison Sociale','Forme','Zone','Localisation','Téléphone','Type'],
        function(r){return [escH(r.raison_sociale||''),r.forme_juridique||'',r.nom_zone||'',r.localisation||'',r.telephone_mobile||r.telephone_fixe||'',r.type_client||''];});
}
function excelStructures(){
    exportExcel('structures',getStructuresParams(),'Structures',
        ['Raison Sociale','Forme Juridique','Zone','Localisation','Tel Fixe','Tel Mobile','Email','Interlocuteur','Type Client','Mode Paiement'],
        function(r){return [r.raison_sociale||'',r.forme_juridique||'',r.nom_zone||'',r.localisation||'',r.telephone_fixe||'',r.telephone_mobile||'',r.adresse_mail||'',r.nom_interlocuteur||'',r.type_client||'',r.mode_paiement||''];});
}

// ── Ventes ───────────────────────────────────────────────────────────────────
function getVentesParams(){return {date_debut:$('#filtre-vente-debut').val()||'',date_fin:$('#filtre-vente-fin').val()||'',id_hotel:$('#filtre-vente-hotel').val()||0,id_statut:$('#filtre-vente-statut').val()||0};}
function printVentes(){
    printTable('ventes',getVentesParams(),'Ventes',
        ['Structure','Statut','État','Début','Fin','Hôtel','Salle','Participants','Chambres dispo','A reloger','H. Partenaire','Montant','Point Focal'],
        function(r){return [escH(r.raison_sociale||''),r.libelle_statut||'',r.etat_vente||'',r.periode_debut||'',r.periode_fin||'',r.nom_hotel||'',r.nom_salle||'',(r.nombre_participants||0),(r.nb_chambres_dispo||0),(r.nb_personnes_reloger||0),escH(r.nom_hotel_partenaire||''),r.montant_vente||0,escH((r.nom_point_focal||'')+' '+(r.prenom_point_focal||''))];});
}
function excelVentes(){
    exportExcel('ventes',getVentesParams(),'Ventes',
        ['Structure','Statut','Etat Vente','Date Debut','Date Fin','Hotel','Salle','Capacite','Participants','Chambres Dispo','A Reloger','Hotel Partenaire','Montant','Nom PF','Prenoms PF','Contact 1','Contact 2','Email PF'],
        function(r){return [r.raison_sociale||'',r.libelle_statut||'',r.etat_vente||'',r.periode_debut||'',r.periode_fin||'',r.nom_hotel||'',r.nom_salle||'',r.capacite_salle||'',r.nombre_participants||0,r.nb_chambres_dispo||0,r.nb_personnes_reloger||0,r.nom_hotel_partenaire||'',r.montant_vente||0,r.nom_point_focal||'',r.prenom_point_focal||'',r.contact1||'',r.contact2||'',r.adresse_mail_pf||''];});
}

// ── Rendez-Vous ──────────────────────────────────────────────────────────────
function getRdvParams(){return {date_debut:$('#filtre-rdv-debut').val(),date_fin:$('#filtre-rdv-fin').val(),id_agent:parseInt($('#filtre-rdv-agent').val())||0};}
function printRdv(){
    printTable('rendezvous',getRdvParams(),'Rendez-Vous',
        ['Date','Heure','Entreprise','Tél. Fixe','Tél. Mobile','Interlocuteur','État','Agent'],
        function(r){return [r.date_rdv||'',r.heure_rdv?r.heure_rdv.substring(0,5):'',escH(r.nom_entreprise||''),r.telephone_fixe||'',r.telephone_mobile||'',escH(r.nom_interlocuteur||''),r.etat||'',escH((r.nom_utilisateur||'')+' '+(r.prenoms_utilisateur||''))];});
}
function excelRdv(){
    exportExcel('rendezvous',getRdvParams(),'Rendez-Vous',
        ['Date','Heure','Entreprise','Tel Fixe','Tel Mobile','Interlocuteur','Contact Interlo.','Etat','Nouvelle Date','Agent'],
        function(r){return [r.date_rdv||'',r.heure_rdv||'',r.nom_entreprise||'',r.telephone_fixe||'',r.telephone_mobile||'',r.nom_interlocuteur||'',r.contact_interlocuteur||'',r.etat||'',r.nouvelle_date_rdv||'',(r.nom_utilisateur||'')+' '+(r.prenoms_utilisateur||'')];});
}

// ── Visites ──────────────────────────────────────────────────────────────────
function printVisites(){
    printTable('visites',getVisitesParams(),'Visites',
        ['Date','Zone','Entreprise','Localisation','Téléphone','Interlocuteur','Type','Agent'],
        function(r){return [r.date_visite||'',r.nom_zone||'',escH(r.raison_sociale||''),r.localisation||'',r.telephone_mobile||r.telephone_fixe||'',escH(r.nom_interlocuteur||''),r.type_client||'',escH((r.nom_utilisateur||'')+' '+(r.prenoms_utilisateur||''))];});
}
function excelVisites(){
    exportExcel('visites',getVisitesParams(),'Visites',
        ['Date','Zone','Raison Sociale','Forme Jur.','Localisation','Tel Fixe','Tel Mobile','Email','Interlocuteur','Contact','Fonction','Type Client','Mode Paiement','Agent'],
        function(r){return [r.date_visite||'',r.nom_zone||'',r.raison_sociale||'',r.forme_juridique||'',r.localisation||'',r.telephone_fixe||'',r.telephone_mobile||'',r.adresse_mail||'',r.nom_interlocuteur||'',r.contact_interlocuteur||'',r.fonction_interlocuteur||'',r.type_client||'',r.mode_paiement||'',(r.nom_utilisateur||'')+' '+(r.prenoms_utilisateur||'')];});
}


// ==================== PAGE PERFORMANCES STANDALONE ====================
function getPerfPageParams(){
    return {date_debut:$('#filtre-perf-debut2').val()||'',date_fin:$('#filtre-perf-fin2').val()||''};
}
function resetFiltresPerfPage(){$('#filtre-perf-debut2,#filtre-perf-fin2').val('');loadPerformancesPage();}
function loadPerformancesPage(){
    var p=getPerfPageParams();
    var $box=$('#perf-page-content');
    if(!$box.length) return;
    $box.html('<div style="text-align:center;padding:40px;color:#94a3b8"><i class="fas fa-spinner fa-spin fa-2x"></i><br><br>Chargement...</div>');
    $.ajax({url:AJAX,type:'GET',data:{entity:'performances',action:'list',date_debut:p.date_debut,date_fin:p.date_fin},dataType:'json',
        success:function(res){
            if(!res.success){$box.html('<div style="text-align:center;padding:30px;color:#dc2626">'+escH(res.message||'Erreur')+'</div>');return;}
            renderPerformancesPage($box,res.data||[],p);
        },
        error:function(xhr,status,err){
            var msg='Erreur serveur';
            try{
                var r=JSON.parse(xhr.responseText);
                msg=r.message||msg;
            }catch(e){
                // réponse non-JSON: afficher les premiers 200 chars pour debug
                if(xhr.responseText) msg='Erreur: '+xhr.responseText.replace(/<[^>]+>/g,'').substring(0,200);
            }
            $box.html('<div style="text-align:center;padding:30px;color:#dc2626;font-size:0.85rem">'+escH(msg)+'</div>');
        }
    });
}
function renderPerformancesPage($box,data,params){
    if(!data.length){$box.html('<div style="text-align:center;padding:40px;color:#94a3b8"><i class="fas fa-trophy fa-2x"></i><br><br>Aucune donn\u00e9e</div>');return;}
    var maxConf=Math.max.apply(null,data.map(function(r){return parseInt(r.nb_confirmes)||0;}));
    var maxMnt =Math.max.apply(null,data.map(function(r){return parseFloat(r.montant_confirme)||0;}));
    var medals=['1\u00b0','2\u00b0','3\u00b0'];
    var rows=data.map(function(r,i){
        var pctConf=maxConf>0?Math.round((parseInt(r.nb_confirmes)||0)/maxConf*100):0;
        var pctMnt =maxMnt >0?Math.round((parseFloat(r.montant_confirme)||0)/maxMnt*100):0;
        var medal=i<3?'<span style="font-size:1.2rem;font-weight:700">'+medals[i]+'</span>':'<span style="color:#94a3b8;font-weight:700">'+(i+1)+'</span>';
        var barC='<div style="background:#e2e8f0;border-radius:4px;height:8px;margin-top:4px"><div style="background:#1d4ed8;height:8px;border-radius:4px;width:'+pctConf+'%"></div></div>';
        var barM='<div style="background:#e2e8f0;border-radius:4px;height:8px;margin-top:4px"><div style="background:#16a34a;height:8px;border-radius:4px;width:'+pctMnt+'%"></div></div>';
        return '<tr style="'+(i%2===0?'background:#f8fafc':'')+'">'
            +'<td style="padding:12px 10px;text-align:center">'+medal+'</td>'
            +'<td style="padding:12px 10px"><strong>'+escH(r.agent||r.login_utilisateur||'')+'</strong><br><span style="color:#64748b;font-size:0.78rem">'+escH(r.login_utilisateur||'')+'</span></td>'
            +'<td style="padding:12px 10px;text-align:center;font-weight:600">'+(r.nb_ventes||0)+'</td>'
            +'<td style="padding:12px 10px"><span style="font-weight:700;color:#1d4ed8">'+(r.nb_confirmes||0)+'</span>'+barC+'</td>'
            +'<td style="padding:12px 10px"><span style="font-weight:700;color:#16a34a">'+fmt(r.montant_confirme)+' FCFA</span>'+barM+'</td>'
            +'<td style="padding:12px 10px;text-align:center;color:#d97706;font-weight:600">'+(r.nb_soldees||0)+'</td>'
            +'<td style="padding:12px 10px;text-align:right;color:#475569">'+fmt(r.montant_total)+' FCFA</td>'
            +'</tr>';
    }).join('');
    var th='<tr style="background:#1e40af;color:#fff">'
        +'<th style="padding:10px;text-align:center;width:50px">#</th>'
        +'<th style="padding:10px">Agent</th>'
        +'<th style="padding:10px;text-align:center">Total ventes</th>'
        +'<th style="padding:10px;min-width:160px">Ventes confirm\u00e9es</th>'
        +'<th style="padding:10px;min-width:180px">Montant confirm\u00e9</th>'
        +'<th style="padding:10px;text-align:center">Sold\u00e9es</th>'
        +'<th style="padding:10px;text-align:right">Montant total</th>'
        +'</tr>';
    var totalConfirme=data.reduce(function(s,r){return s+parseFloat(r.montant_confirme||0);},0);
    var footerRow='<tr style="background:#1e3a8a;color:#fff;font-weight:700">'
        +'<td colspan="4" style="padding:10px;text-align:right">Total montants confirmés :</td>'
        +'<td style="padding:10px;font-size:1.05rem;color:#86efac">'+fmt(totalConfirme)+' FCFA</td>'
        +'<td colspan="2" style="padding:10px"></td>'
        +'</tr>';
    $box.html('<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead>'+th+'</thead><tbody>'+rows+'</tbody><tfoot>'+footerRow+'</tfoot></table></div>');
}
// Surcharger les fonctions print/pdf/csv pour utiliser les bons filtres sur la page standalone
function printPerformancesPage(){
    var p=getPerfPageParams();
    $.get(AJAX,{entity:'performances',action:'list',date_debut:p.date_debut,date_fin:p.date_fin},function(res){
        if(!res.success){showToast(res.message||'Erreur','error');return;}
        _openPerfPrintWindow(res.data||[],p,'print');
    });
}
function pdfPerformancesPage(){
    var p=getPerfPageParams();
    $.get(AJAX,{entity:'performances',action:'list',date_debut:p.date_debut,date_fin:p.date_fin},function(res){
        if(!res.success){showToast(res.message||'Erreur','error');return;}
        _openPerfPrintWindow(res.data||[],p,'pdf');
    });
}
function csvPerformancesPage(){ showToast('Export CSV désactivé.','info'); }
function _openPerfPrintWindow(data,params,mode){
    var deb=params.date_debut,fin=params.date_fin;
    var medals=['1\u00b0','2\u00b0','3\u00b0'];
    var lignes=data.map(function(r,i){
        return '<tr style="'+(i%2===0?'background:#f8fafc':'')+'">'
            +'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:700">'+(i<3?medals[i]:i+1)+'</td>'
            +'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0"><strong>'+(r.agent||r.login_utilisateur||'')+'</strong></td>'
            +'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center">'+(r.nb_ventes||0)+'</td>'
            +'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;color:#1d4ed8;font-weight:700">'+(r.nb_confirmes||0)+'</td>'
            +'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;color:#16a34a;font-weight:700">'+fmt(r.montant_confirme)+' FCFA</td>'
            +'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;color:#d97706">'+(r.nb_soldees||0)+'</td>'
            +'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right">'+fmt(r.montant_total)+' FCFA</td>'
            +'</tr>';
    }).join('')||'<tr><td colspan="7" style="padding:14px;text-align:center;color:#94a3b8">Aucun r\u00e9sultat</td></tr>';
    var periode=(deb||fin)?'P\u00e9riode : '+(deb||'...')+' \u2192 '+(fin||'...'):'Toutes p\u00e9riodes';
    var isPdf=mode==='pdf';
    var w=window.open('','_blank','width=1050,height=720');
    w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8">'
        +'<title>Performances'+(isPdf?' - PDF':'')+'</title>'
        +'<style>body{font-family:Arial,sans-serif;padding:24px;color:#1e293b;font-size:0.88rem}'
        +'table{width:100%;border-collapse:collapse}'
        +(isPdf?'@page{size:A4 landscape;margin:12mm}':'@page{size:A4;margin:12mm}')
        +'@media print{.no-print{display:none}body{padding:10px}}'
        +'</style></head><body>'
        +printHeader('\uD83C\uDFC6 Performances des Agents', periode)
        +'<div class="no-print" style="margin-bottom:14px">'
        +'<button onclick="window.print()" style="padding:8px 20px;background:'+(isPdf?'#dc2626':'#1d4ed8')+';color:#fff;border:none;border-radius:6px;cursor:pointer">'
        +(isPdf?'\uD83D\uDCC4 Enregistrer en PDF':'\uD83D\uDDA8 Imprimer')+'</button></div>'
        +'<table><thead><tr>'
        +'<th style="padding:9px;background:#1e40af;color:#fff;text-align:center">#</th>'
        +'<th style="padding:9px;background:#1e40af;color:#fff">Agent</th>'
        +'<th style="padding:9px;background:#1e40af;color:#fff;text-align:center">Total ventes</th>'
        +'<th style="padding:9px;background:#1e40af;color:#fff;text-align:center">Confirm\u00e9es</th>'
        +'<th style="padding:9px;background:#1e40af;color:#fff;text-align:right">Mnt confirm\u00e9</th>'
        +'<th style="padding:9px;background:#1e40af;color:#fff;text-align:center">Sold\u00e9es</th>'
        +'<th style="padding:9px;background:#1e40af;color:#fff;text-align:right">Mnt total</th>'
        +'</tr></thead><tbody>'+lignes+'</tbody></table>'
        +'</body></html>');
    w.document.close();
}
function _exportPerfCsv(data,params){
    if(!data.length){showToast('Aucune donn\u00e9e.','warning');return;}
    var headers=['Rang','Agent','Login','Total Ventes','Ventes Confirm\u00e9es','Montant Confirm\u00e9','Ventes Sold\u00e9es','Montant Sold\u00e9','Montant Total'];
    var lines=[headers.join(',')];
    data.forEach(function(r,i){
        var cells=[i+1,r.agent||r.login_utilisateur||'',r.login_utilisateur||'',r.nb_ventes||0,r.nb_confirmes||0,r.montant_confirme||0,r.nb_soldees||0,r.montant_solde||0,r.montant_total||0];
        lines.push(cells.map(function(c){return '"'+String(c).replace(/"/g,'""')+'"';}).join(','));
    });
    var blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Performances_'+new Date().toISOString().slice(0,10)+'.csv';a.click();
}


// ==================== RESET BASE DE DONNÉES ====================
function openResetModal(){
    var step1Html='<div style="padding:10px 0">'
        +'<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:14px;margin-bottom:16px">'
        +'<p style="color:#b91c1c;font-weight:700;margin:0 0 8px"><i class="fas fa-exclamation-triangle"></i> ATTENTION — Action irréversible</p>'
        +'<p style="color:#7f1d1d;margin:0;font-size:0.9rem">Cette opération supprimera <strong>toutes les données</strong> de la base (ventes, rendez-vous, visites, structures, etc.).<br>Seul votre compte Super Administrateur sera conservé.</p>'
        +'</div>'
        +'<p style="color:#374151;margin-bottom:8px">Étape 1/2 — Tapez <strong>CONFIRMER</strong> pour continuer :</p>'
        +'<input type="text" id="reset-confirm1" placeholder="Tapez CONFIRMER" style="width:100%;padding:8px 12px;border:2px solid #e5e7eb;border-radius:6px;font-size:1rem;box-sizing:border-box">'
        +'</div>';
    openModal('Réinitialisation BDD','fa-database',step1Html,'modal-sm',function(){
        var val1=$('#reset-confirm1').val().trim();
        if(val1!=='CONFIRMER'){showToast('Veuillez taper exactement CONFIRMER.','error');return;}
        // Étape 2
        var step2Html='<div style="padding:10px 0">'
            +'<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:14px;margin-bottom:16px">'
            +'<p style="color:#c2410c;font-weight:700;margin:0 0 8px"><i class="fas fa-exclamation-circle"></i> Dernière confirmation</p>'
            +'<p style="color:#7c2d12;margin:0;font-size:0.9rem">Vous êtes sur le point de <strong>supprimer définitivement</strong> toutes les données. Cette action est <strong>irréversible</strong>.</p>'
            +'</div>'
            +'<p style="color:#374151;margin-bottom:8px">Étape 2/2 — Tapez <strong>REINITIALISER</strong> pour confirmer :</p>'
            +'<input type="text" id="reset-confirm2" placeholder="Tapez REINITIALISER" style="width:100%;padding:8px 12px;border:2px solid #e5e7eb;border-radius:6px;font-size:1rem;box-sizing:border-box">'
            +'</div>';
        $('#modal-body').html(step2Html);
        $('#modal-title').html('<i class="fas fa-exclamation-triangle" style="color:#dc2626"></i> Confirmation finale');
        $('#modal-save').off('click').on('click',function(){
            var val2=$('#reset-confirm2').val().trim();
            if(val2!=='REINITIALISER'){showToast('Veuillez taper exactement REINITIALISER.','error');return;}
            $('#modal-save').prop('disabled',true).html('<i class="fas fa-spinner fa-spin"></i> Réinitialisation...');
            $.ajax({url:AJAX,type:'POST',
                data:{entity:'admin',action:'reset_all',confirm1:'CONFIRMER',confirm2:'REINITIALISER'},
                success:function(res){
                    if(res.success){
                        closeModal();
                        showToast(res.message||'Base réinitialisée !','success');
                        // Recharger le dashboard sans déconnecter
                        setTimeout(function(){ loadDashboard(); showPage('dashboard'); },800);
                    } else {
                        showToast(res.message||'Erreur','error');
                        $('#modal-save').prop('disabled',false).html('<i class="fas fa-save"></i> Enregistrer');
                    }
                },
                error:function(){ showToast('Erreur serveur','error'); $('#modal-save').prop('disabled',false).html('<i class="fas fa-save"></i> Enregistrer'); }
            });
        });
    },'Continuer →');
}

// ==================== ADMIN ACTIONS ====================
function resetPasswordModal(id,login){
    var body='<div class="form-grid"><div class="form-group col-full"><label>Nouveau mot de passe pour <strong>'+login+'</strong></label><input type="password" id="new-mdp-reset" placeholder="Minimum 6 caract\u00e8res"></div></div>';
    openModal('R\u00e9initialiser MDP','fa-key',body,'modal-sm',function(){
        var mdp=$('#new-mdp-reset').val();
        if(!mdp||mdp.length<6)return showToast('Minimum 6 caract\u00e8res.','error');
        ajaxCall({data:{entity:'utilisateurs',action:'reset_password',id:id,nouveau_mdp:mdp}},function(){showToast('Mot de passe r\u00e9initialis\u00e9 !','success');closeModal();});
    },'R\u00e9initialiser');
}
function openChangeMdpModal(){
    var body='<div class="form-grid">'+fg('Ancien mot de passe',fi('ancien_mdp','','','password'),true)+fg('Nouveau mot de passe',fi('nouveau_mdp','','Min. 6 caract\u00e8res','password'),true)+fg('Confirmer',fi('confirmer_mdp','','','password'),true)+'</div>';
    openModal('Changer mon mot de passe','fa-lock',body,'modal-sm',function(){
        var data={entity:'profil',action:'change_password'};
        $('#modal-body :input[name]').each(function(){data[$(this).attr('name')]=$(this).val();});
        ajaxCall({data:data},function(){showToast('Mot de passe modifi\u00e9 !','success');closeModal();});
    },'Modifier');
}

// ==================== TOAST ====================
function showToast(msg,type){
    type=type||'info';var icons={success:'fa-check-circle',error:'fa-times-circle',info:'fa-info-circle',warning:'fa-exclamation-triangle'};
    var $t=$('<div class="toast '+type+'"><i class="fas '+(icons[type]||icons.info)+'"></i> '+msg+'</div>');
    $('#toast-container').append($t);setTimeout(function(){$t.fadeOut(400,function(){$(this).remove();});},4000);
}

// ==================== DROITS D'ACCÈS ====================
var DROITS_CURRENT_ROLE = 'utilisateur';

var DROITS_MODULES_LABELS = {
    dashboard:          'Tableau de bord',
    rendezvous:         'Rendez-Vous',
    visites:            'Visites',
    performances:       'Performances',
    structures:         'Structures',
    proforma:           'Proforma',
    ventes:             'Ventes',
    disponibilite_salles:  'Dispo. Salles',
    disponibilite_chambre: 'Dispo. Chambres',
    hotels_partenaires: 'Hôtels Partenaires',
    zones:              'Zones',
    sites_hotels:       'Sites Hôtels',
    salles:             'Salles',
    statuts:            'Statuts',
    fonctions:          'Fonctions',
    utilisateurs:       'Utilisateurs',
    societe:            'Société',
    famille:            'Familles',
    sous_famille:       'Sous-Familles',
    categorie:          'Catégories',
    prestation:         'Prestations',
    article:            'Articles',
    taxe:               'Taxes',
    taxe_nuitee:        'Taxe Nuitée',
    chambre:            'Chambres',
    droits_acces:       "Droits d'accès"
};

var DROITS_ROLE_DESCS = {
    superadmin:     '<i class="fas fa-crown" style="color:#d97706"></i> <strong>Super Administrateur</strong> — Tous les droits, non modifiables.',
    administrateur: '<i class="fas fa-user-shield" style="color:#dc2626"></i> <strong>Administrateur</strong> — Accès complet. Peut gérer toutes les données sauf les droits.',
    editeur:        '<i class="fas fa-user-edit" style="color:#7c3aed"></i> <strong>Éditeur</strong> — Accès étendu. Peut créer et modifier dans les modules autorisés.',
    utilisateur:    '<i class="fas fa-user" style="color:#2563eb"></i> <strong>Utilisateur</strong> — Accès de base. Saisie de ses propres données uniquement.'
};

function loadDroitsAcces(role){
    DROITS_CURRENT_ROLE = role||'editeur';
    $('#droits-loading').show(); $('#droits-content').hide();
    $('#droits-role-desc').html(DROITS_ROLE_DESCS[DROITS_CURRENT_ROLE]||'');
    $.get(AJAX,{entity:'droits_acces',action:'get_role',role:DROITS_CURRENT_ROLE},function(res){
        $('#droits-loading').hide();
        if(!res.success){ showToast(res.message||'Erreur chargement droits','error'); return; }
        renderDroitsGrid(DROITS_CURRENT_ROLE, res.data||[]);
        $('#droits-content').show();
        // Masquer le bouton save pour superadmin et administrateur (read-only)
        $('#droits-save-bar').toggle(DROITS_CURRENT_ROLE!=='superadmin' && DROITS_CURRENT_ROLE!=='administrateur');
    });
}

function selectDroitsTab(role, el){
    DROITS_CURRENT_ROLE = role;
    $('.droits-tab').removeClass('active');
    $(el).addClass('active');
    loadDroitsAcces(role);
}

function renderDroitsGrid(role, data){
    // superadmin : lecture seule (droits figés) ; administrateur : lecture seule (ne peut pas modifier les droits)
    var isReadOnly = (role==='superadmin' || role==='administrateur');
    var byModule = {};
    data.forEach(function(d){ byModule[d.module]=d; });

    var modules = Object.keys(DROITS_MODULES_LABELS);
    var html = '<table class="droits-table">';
    html += '<thead><tr>'
        +'<th style="width:220px">Module</th>'
        +'<th style="text-align:center;width:80px"><i class="fas fa-eye"></i><br><span>Voir</span></th>'
        +'<th style="text-align:center;width:80px"><i class="fas fa-plus"></i><br><span>Créer</span></th>'
        +'<th style="text-align:center;width:80px"><i class="fas fa-edit"></i><br><span>Modifier</span></th>'
        +'<th style="text-align:center;width:80px"><i class="fas fa-trash"></i><br><span>Supprimer</span></th>'
        +'</tr></thead><tbody>';

    // Groupes de modules
    var groups = [
        {label:'Principal', icon:'fa-tachometer-alt', modules:['dashboard','rendezvous','visites','performances','proforma']},
        {label:'Commercial', icon:'fa-euro-sign', modules:['structures','ventes']},
        {label:'Référentiels', icon:'fa-calendar-check', modules:['disponibilite_salles','disponibilite_chambre','hotels_partenaires']},
        {label:'Administration', icon:'fa-cogs', modules:['zones','sites_hotels','salles','statuts','fonctions','utilisateurs','societe','famille','sous_famille','categorie','prestation','article','taxe','taxe_nuitee','chambre','droits_acces']}
    ];

    groups.forEach(function(g){
        html += '<tr class="droits-group-row"><td colspan="5"><i class="fas '+g.icon+'"></i> '+g.label+'</td></tr>';
        g.modules.forEach(function(mod){
            var d = byModule[mod] || {peut_voir:0,peut_creer:0,peut_modifier:0,peut_supprimer:0};
            var disabled = isReadOnly ? 'disabled' : '';
            var cb = function(name, val){
                // Conversion explicite : PHP retourne "0"/"1" (strings) — "0" est truthy en JS!
                var checked = (parseInt(val) === 1);
                if(isReadOnly) return '<span style="color:'+(checked?'#16a34a':'#dc2626')+'"><i class="fas '+(checked?'fa-check':'fa-times')+'"></i></span>';
                return '<input type="checkbox" class="droits-cb" data-module="'+mod+'" data-droit="'+name+'" '+(checked?'checked':'')+' '+disabled+'>';
            };
            html += '<tr>'
                +'<td class="droits-module-name"><i class="fas fa-grip-lines" style="color:#94a3b8;margin-right:8px;font-size:0.75rem"></i>'+escH(DROITS_MODULES_LABELS[mod]||mod)+'</td>'
                +'<td style="text-align:center">'+cb('peut_voir', d.peut_voir)+'</td>'
                +'<td style="text-align:center">'+cb('peut_creer', d.peut_creer)+'</td>'
                +'<td style="text-align:center">'+cb('peut_modifier', d.peut_modifier)+'</td>'
                +'<td style="text-align:center">'+cb('peut_supprimer', d.peut_supprimer)+'</td>'
                +'</tr>';
        });
    });
    html += '</tbody></table>';
    $('#droits-grid').html(html);

    // Quand "Voir" est décochée : désactiver les autres droits automatiquement
    if(!isReadOnly){
        $(document).off('change','.droits-cb[data-droit="peut_voir"]').on('change','.droits-cb[data-droit="peut_voir"]',function(){
            var mod=$(this).data('module'); var checked=$(this).is(':checked');
            if(!checked) $('.droits-cb[data-module="'+mod+'"]').not(this).prop('checked',false);
        });
        $(document).off('change','.droits-cb[data-droit!="peut_voir"]').on('change','.droits-cb[data-droit!="peut_voir"]',function(){
            var mod=$(this).data('module');
            if($(this).is(':checked')) $('.droits-cb[data-module="'+mod+'"][data-droit="peut_voir"]').prop('checked',true);
        });
    }
}

function saveDroits(){
    if(DROITS_CURRENT_ROLE==='superadmin'){ showToast('Les droits Super Admin ne sont pas modifiables.','error'); return; }
    var droits=[];
    Object.keys(DROITS_MODULES_LABELS).forEach(function(mod){
        droits.push({
            module: mod,
            peut_voir:       $('.droits-cb[data-module="'+mod+'"][data-droit="peut_voir"]').is(':checked')?1:0,
            peut_creer:      $('.droits-cb[data-module="'+mod+'"][data-droit="peut_creer"]').is(':checked')?1:0,
            peut_modifier:   $('.droits-cb[data-module="'+mod+'"][data-droit="peut_modifier"]').is(':checked')?1:0,
            peut_supprimer:  $('.droits-cb[data-module="'+mod+'"][data-droit="peut_supprimer"]').is(':checked')?1:0,
        });
    });
    // Désactiver le bouton pendant la sauvegarde
    var $btn=$('#btn-save-droits');
    $btn.prop('disabled',true).html('<i class="fas fa-spinner fa-spin"></i> Enregistrement...');
    ajaxCall({data:{entity:'droits_acces',action:'save_role',role:DROITS_CURRENT_ROLE,droits:JSON.stringify(droits)}},
    function(res){
        // Confirmer la persistance : recharger depuis la BDD
        var nb = res.data && res.data.saved ? res.data.saved : '?';
        showToast('Droits enregistrés en base ('+nb+' modules) — Rôle : '+DROITS_CURRENT_ROLE,'success');
        // Rechargement depuis BDD pour confirmer que les données sont bien persistées
        loadDroitsAcces(DROITS_CURRENT_ROLE);
    },
    function(){
        // En cas d'erreur : réactiver le bouton
        $btn.prop('disabled',false).html('<i class="fas fa-save"></i> Enregistrer les droits');
    });
}

